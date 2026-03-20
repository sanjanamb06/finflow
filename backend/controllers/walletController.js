const { validationResult } = require('express-validator');
const db = require('../config/db');
const { sendEmail }    = require('../config/mailer');
const { depositEmail } = require('../utils/emailTemplates');

// ── GET /api/wallet ──────────────────────────────────────────
const getBalance = async (req, res) => {
  try {
    const [rows] = await db.query(
      'SELECT balance FROM wallets WHERE user_id = ?',
      [req.userId]
    );
    if (rows.length === 0) {
      return res.status(404).json({ error: 'Wallet not found.' });
    }
    return res.status(200).json({ balance: parseFloat(rows[0].balance) });
  } catch (err) {
    console.error('[getBalance]', err);
    return res.status(500).json({ error: 'Could not fetch balance.' });
  }
};

// ── POST /api/wallet/deposit ─────────────────────────────────
const deposit = async (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({ errors: errors.array() });
  }

  const amount = parseFloat(req.body.amount);

  try {
    // Update balance
    await db.query(
      'UPDATE wallets SET balance = balance + ? WHERE user_id = ?',
      [amount, req.userId]
    );

    // Log deposit transaction
    await db.query(
      `INSERT INTO transactions (sender_id, receiver_id, amount, type, status, description)
       VALUES (NULL, ?, ?, 'DEPOSIT', 'COMPLETED', 'Wallet top-up')`,
      [req.userId, amount]
    );

    // Return updated balance
    const [rows] = await db.query(
      'SELECT u.full_name, u.email, w.balance FROM wallets w JOIN users u ON w.user_id = u.id WHERE w.user_id = ?',
      [req.userId]
    );
    
    const { full_name, email, balance } = rows[0];
    const newBalance = parseFloat(balance);

    // Send Deposit Confirmation Email (async)
    const emailData = depositEmail({ full_name, amount, new_balance: newBalance });
    sendEmail(email, emailData.subject, emailData.html);

    return res.status(200).json({
      message: `₹${amount.toFixed(2)} added to your wallet.`,
      balance: newBalance,
    });
  } catch (err) {
    console.error('[deposit]', err);
    return res.status(500).json({ error: 'Deposit failed.' });
  }
};

module.exports = { getBalance, deposit };
