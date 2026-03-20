const { validationResult } = require('express-validator');
const db = require('../config/db');

/**
 * Helper to assert the user is a BUSINESS account.
 */
const assertBusiness = async (userId) => {
  const [rows] = await db.query('SELECT account_type FROM users WHERE id = ?', [userId]);
  if (!rows[0] || rows[0].account_type !== 'BUSINESS') {
    throw new Error('ONLY_BUSINESS');
  }
};

/**
 * Helper to calculate EMI (Equated Monthly Installment)
 * Formula: E = P * r * (1+r)^n / ((1+r)^n - 1)
 * P = Principal, r = monthly interest rate (annual / 12 / 100), n = tenure in months
 */
const calculateEMI = (principal, annualInterestRate, months) => {
  const r = annualInterestRate / 12 / 100;
  if (r === 0) return principal / months;
  const emi = principal * r * Math.pow(1 + r, months) / (Math.pow(1 + r, months) - 1);
  return emi;
};

// ── 1. Apply for Loan ───────────────────────────────────────────
const applyForLoan = async (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) return res.status(400).json({ errors: errors.array() });

  const userId = req.userId;
  const { amount_requested, tenure_months, purpose, interest_rate: userRate, lender_name } = req.body;
  const interestRate = parseFloat(userRate) || 12.5; // Default 12.5% if not provided

  const conn = await db.getConnection();
  try {
    await conn.beginTransaction();

    // 1. Insert application (Pending status by default, but for MVP we auto-approve instantly)
    // In a real app, an admin would review "PENDING" loans.
    // We will auto-approve up to ₹500,000 for the MVP demo.
    const amountFloat = parseFloat(amount_requested);
    const emi = calculateEMI(amountFloat, interestRate, parseInt(tenure_months, 10));

    const isAutoApproved = amountFloat <= 500000;
    const initialStatus = isAutoApproved ? 'ACTIVE' : 'PENDING';
    const approvedAmount = isAutoApproved ? amountFloat : null;
    const approvedTime = isAutoApproved ? new Date() : null;

    const [insertResult] = await conn.query(
      `INSERT INTO loans 
        (borrower_id, lender_name, amount_requested, amount_approved, interest_rate, tenure_months, emi_amount, status, purpose, approved_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        userId,
        lender_name || null,
        amountFloat, 
        approvedAmount, 
        interestRate, 
        tenure_months, 
        isAutoApproved ? emi : null, 
        initialStatus, 
        purpose, 
        approvedTime
      ]
    );

    // 2. If auto-approved, disburse funds immediately
    if (isAutoApproved) {
      await conn.query('UPDATE wallets SET balance = balance + ? WHERE user_id = ?', [amountFloat, userId]);
      await conn.query(
        `INSERT INTO transactions (sender_id, receiver_id, amount, type, status, description)
         VALUES (NULL, ?, ?, 'DEPOSIT', 'COMPLETED', ?)`,
        [userId, amountFloat, `Loan Disbursement #${insertResult.insertId}`]
      );
    }

    await conn.commit();

    // Return the new active balance
    const [w] = await db.query('SELECT balance FROM wallets WHERE user_id = ?', [userId]);

    return res.status(201).json({
      message: isAutoApproved 
        ? `Loan instantly approved! ₹${amountFloat.toFixed(2)} credited to your wallet.`
        : 'Loan application submitted for manual review.',
      loan_id: insertResult.insertId,
      status: initialStatus,
      emi: isAutoApproved ? emi : null,
      balance: parseFloat(w[0].balance)
    });

  } catch (err) {
    await conn.rollback();
    console.error('[applyForLoan]', err);
    return res.status(500).json({ error: 'Failed to process loan application.' });
  } finally {
    conn.release();
  }
};

// ── 2. Get Loans ────────────────────────────────────────────────
const getLoans = async (req, res) => {
  try {
    const [loans] = await db.query(
      `SELECT l.*, 
        (SELECT IFNULL(SUM(amount_paid), 0) FROM loan_repayments lr WHERE lr.loan_id = l.id) AS total_repaid
       FROM loans l
       WHERE l.borrower_id = ?
       ORDER BY l.applied_at DESC`,
      [req.userId]
    );

    // Calculate remaining logic dynamically
    const formattedLoans = loans.map(l => {
      const repaid = parseFloat(l.total_repaid || 0);
      let totalDue = 0;
      if (l.status === 'ACTIVE' || l.status === 'CLOSED') {
        totalDue = parseFloat(l.emi_amount) * parseInt(l.tenure_months, 10);
      }
      return {
        ...l,
        total_due: totalDue,
        total_repaid: repaid,
        remaining_balance: totalDue > 0 ? Math.max(0, totalDue - repaid) : 0
      };
    });

    return res.status(200).json({ loans: formattedLoans });
  } catch (err) {
    console.error('[getLoans]', err);
    return res.status(500).json({ error: 'Failed to fetch loans.' });
  }
};

// ── 3. Repay Loan ───────────────────────────────────────────────
const repayLoan = async (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) return res.status(400).json({ errors: errors.array() });

  const { id } = req.params;
  const { amount } = req.body;
  const payAmount = parseFloat(amount);
  const userId = req.userId;

  const conn = await db.getConnection();
  try {
    await conn.beginTransaction();

    // 1. Lock Loan
    const [loanRows] = await conn.query('SELECT * FROM loans WHERE id = ? FOR UPDATE', [id]);
    if (loanRows.length === 0) throw new Error('NOT_FOUND');
    const loan = loanRows[0];

    // Authorize & Verify Status
    if (loan.borrower_id !== userId) throw new Error('UNAUTHORIZED');
    if (loan.status !== 'ACTIVE') throw new Error('NOT_ACTIVE');

    // Calculate total due and repaid
    const [repayRows] = await conn.query('SELECT SUM(amount_paid) as total_paid FROM loan_repayments WHERE loan_id = ?', [id]);
    const totalPaid = parseFloat(repayRows[0].total_paid || 0);
    const totalDue = parseFloat(loan.emi_amount) * parseInt(loan.tenure_months, 10);
    const remaining = totalDue - totalPaid;

    if (payAmount > remaining + 0.01) { // 1 cent buffer for float math
      throw new Error(`OVERPAYMENT:${remaining}`);
    }

    // 2. Lock Wallet & Check Balance
    const [walletRows] = await conn.query('SELECT balance FROM wallets WHERE user_id = ? FOR UPDATE', [userId]);
    const balance = parseFloat(walletRows[0].balance);
    if (balance < payAmount) throw new Error('INSUFFICIENT_FUNDS');

    // 3. Deduct Wallet
    await conn.query('UPDATE wallets SET balance = balance - ? WHERE user_id = ?', [payAmount, userId]);

    // 4. Log Repayment
    await conn.query('INSERT INTO loan_repayments (loan_id, amount_paid) VALUES (?, ?)', [id, payAmount]);

    // 5. Check if Closed
    if (Math.abs(remaining - payAmount) < 0.1) {
      await conn.query('UPDATE loans SET status = "CLOSED" WHERE id = ?', [id]);
    }

    // 6. Log Transaction
    await conn.query(
      `INSERT INTO transactions (sender_id, receiver_id, amount, type, status, description)
       VALUES (?, NULL, ?, 'TRANSFER', 'COMPLETED', ?)`,
      [userId, payAmount, `Loan Repayment #${id}`]
    );

    await conn.commit();

    const [updatedWallet] = await conn.query('SELECT balance FROM wallets WHERE user_id = ?', [userId]);

    return res.status(200).json({
      message: `Successfully repaid ₹${payAmount.toFixed(2)} towards your loan.`,
      balance: parseFloat(updatedWallet[0].balance)
    });

  } catch (err) {
    await conn.rollback();
    console.error('[repayLoan]', err.message);
    const m = err.message;
    if (m === 'NOT_FOUND') return res.status(404).json({ error: 'Loan not found.' });
    if (m === 'UNAUTHORIZED') return res.status(403).json({ error: 'Not your loan to repay.' });
    if (m === 'NOT_ACTIVE') return res.status(400).json({ error: 'Loan is not actively accepting repayments.' });
    if (m === 'INSUFFICIENT_FUNDS') return res.status(400).json({ error: 'Insufficient wallet balance.' });
    if (m.startsWith('OVERPAYMENT:')) {
      const rem = parseFloat(m.split(':')[1]).toFixed(2);
      return res.status(400).json({ error: `Cannot overpay. Your remaining balance is only ₹${rem}.` });
    }
    return res.status(500).json({ error: 'Failed to process repayment.' });
  } finally {
    conn.release();
  }
};

module.exports = { applyForLoan, getLoans, repayLoan };
