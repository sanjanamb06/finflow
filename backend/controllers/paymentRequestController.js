const { v4: uuidv4 } = require('uuid');
const { validationResult } = require('express-validator');
const db = require('../config/db');
const { sendEmail } = require('../config/mailer');
const { paymentRequestEmail, paymentRequestPaidEmail } = require('../utils/emailTemplates');

// ── GET /api/payment-requests/pay/:token (Public) ────────────
const getRequestDetails = async (req, res) => {
  const { token } = req.params;

  try {
    const [rows] = await db.query(
      `SELECT pr.*, u.full_name AS requester_name 
       FROM payment_requests pr
       JOIN users u ON pr.requester_id = u.id
       WHERE pr.token = ?`,
      [token]
    );

    if (rows.length === 0) {
      return res.status(404).json({ error: 'Payment request link is invalid or does not exist.' });
    }

    const pr = rows[0];

    // Check expiration
    if (new Date() > new Date(pr.expires_at)) {
      if (pr.status === 'PENDING') {
        await db.query('UPDATE payment_requests SET status = "EXPIRED" WHERE id = ?', [pr.id]);
        pr.status = 'EXPIRED';
      }
    }

    return res.status(200).json({ request: pr });
  } catch (err) {
    console.error('[getRequestDetails]', err);
    return res.status(500).json({ error: 'Server error retrieving request.' });
  }
};

// ── POST /api/payment-requests (Protected) ───────────────────
const createRequest = async (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) return res.status(400).json({ errors: errors.array() });

  const { payer_email, amount, description } = req.body;
  const requesterId = req.userId;

  try {
    // 1. Get requester info for the email
    const [userRows] = await db.query('SELECT full_name, email FROM users WHERE id = ?', [requesterId]);
    const requester = userRows[0];

    // Prevent self-request
    if (payer_email.toLowerCase() === requester.email.toLowerCase()) {
      return res.status(400).json({ error: 'You cannot request money from yourself.' });
    }

    // 2. Generate secure token & expiry (7 days)
    const token = uuidv4() + '-' + Date.now();
    const expiresAt = new Date();
    expiresAt.setDate(expiresAt.getDate() + 7);

    // 3. Save to DB
    await db.query(
      `INSERT INTO payment_requests 
        (requester_id, payer_email, amount, description, token, expires_at)
       VALUES (?, ?, ?, ?, ?, ?)`,
      [requesterId, payer_email, amount, description || null, token, expiresAt]
    );

    // 4. Send email to payer (async)
    const payLink = `${process.env.FRONTEND_URL}/request/${token}`;
    const emailData = paymentRequestEmail({
      requester_name: requester.full_name,
      payer_email,
      amount,
      description,
      pay_link: payLink,
      expires_at: expiresAt,
    });
    
    sendEmail(payer_email, emailData.subject, emailData.html);

    return res.status(201).json({ 
      message: `Payment request sent to ${payer_email}.`,
      token 
    });
  } catch (err) {
    console.error('[createRequest]', err);
    return res.status(500).json({ error: 'Failed to create payment request.' });
  }
};

// ── POST /api/payment-requests/pay/:token (Protected) ────────
const payRequest = async (req, res) => {
  const { token } = req.params;
  const payerId = req.userId; // The person logged in submitting the payment

  const conn = await db.getConnection();
  try {
    await conn.beginTransaction();

    // 1. Lock request row
    const [prRows] = await conn.query(
      `SELECT pr.*, u.full_name AS requester_name, u.email AS requester_email 
       FROM payment_requests pr
       JOIN users u ON pr.requester_id = u.id
       WHERE pr.token = ? FOR UPDATE`,
      [token]
    );

    if (prRows.length === 0) throw new Error('NOT_FOUND');
    const pr = prRows[0];

    // 2. Validate request state
    if (pr.status === 'PAID') throw new Error('ALREADY_PAID');
    if (pr.status === 'CANCELLED') throw new Error('CANCELLED');
    if (new Date() > new Date(pr.expires_at)) {
      await conn.query('UPDATE payment_requests SET status = "EXPIRED" WHERE id = ?', [pr.id]);
      throw new Error('EXPIRED');
    }
    
    // Prevent paying your own request (edge case)
    if (payerId === pr.requester_id) throw new Error('SELF_PAY');

    const amount = parseFloat(pr.amount);

    // 3. Lock payer wallet and check balance
    const [payerWallet] = await conn.query(
      'SELECT balance FROM wallets WHERE user_id = ? FOR UPDATE',
      [payerId]
    );
    if (payerWallet.length === 0) throw new Error('NO_WALLET');
    if (parseFloat(payerWallet[0].balance) < amount) throw new Error('INSUFFICIENT_FUNDS');

    // 4. Get payer email for notification
    const [payerUser] = await conn.query('SELECT email FROM users WHERE id = ?', [payerId]);

    // 5. Transfer funds
    await conn.query('UPDATE wallets SET balance = balance - ? WHERE user_id = ?', [amount, payerId]);
    await conn.query('UPDATE wallets SET balance = balance + ? WHERE user_id = ?', [amount, pr.requester_id]);

    // 6. Log transaction linking it to the request (stored in description)
    await conn.query(
      `INSERT INTO transactions (sender_id, receiver_id, amount, type, status, description)
       VALUES (?, ?, ?, 'PAYMENT_REQUEST', 'COMPLETED', ?)`,
      [payerId, pr.requester_id, amount, `Paid request: ${pr.description || 'No note'}`]
    );

    // 7. Mark request as PAID
    await conn.query(
      'UPDATE payment_requests SET status = "PAID", paid_at = CURRENT_TIMESTAMP WHERE id = ?',
      [pr.id]
    );

    await conn.commit();

    // 8. Notify requester (async)
    const emailData = paymentRequestPaidEmail({
      requester_name: pr.requester_name,
      payer_email: payerUser[0].email,
      amount
    });
    sendEmail(pr.requester_email, emailData.subject, emailData.html);

    // Fetch new logged-in balance
    const [updatedWallet] = await conn.query('SELECT balance FROM wallets WHERE user_id = ?', [payerId]);

    return res.status(200).json({
      message: `Payment request of ₹${amount.toFixed(2)} fulfilled successfully!`,
      balance: parseFloat(updatedWallet[0].balance)
    });

  } catch (err) {
    await conn.rollback();
    console.error('[payRequest]', err.message);
    
    const statusMap = {
      NOT_FOUND: [404, 'Payment request not found.'],
      ALREADY_PAID: [400, 'This request has already been paid.'],
      CANCELLED: [400, 'This request was cancelled by the requester.'],
      EXPIRED: [400, 'This payment link has expired.'],
      SELF_PAY: [400, 'You cannot pay your own request.'],
      NO_WALLET: [404, 'Wallet not found.'],
      INSUFFICIENT_FUNDS: [400, 'Insufficient funds to pay this request. Add money to your wallet first.'],
    };
    
    if (statusMap[err.message]) {
      return res.status(statusMap[err.message][0]).json({ error: statusMap[err.message][1] });
    }
    return res.status(500).json({ error: 'Failed to process payment request.' });
  } finally {
    conn.release();
  }
};

// ── GET /api/payment-requests (Protected) ─────────────────────
const getSentRequests = async (req, res) => {
  try {
    const [rows] = await db.query(
      `SELECT * FROM payment_requests 
       WHERE requester_id = ? 
       ORDER BY created_at DESC`,
      [req.userId]
    );
    return res.status(200).json({ requests: rows });
  } catch (err) {
    return res.status(500).json({ error: 'Failed to fetch payment requests.' });
  }
};

module.exports = { createRequest, getRequestDetails, payRequest, getSentRequests };
