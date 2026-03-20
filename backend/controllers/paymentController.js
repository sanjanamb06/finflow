const { validationResult } = require('express-validator');
const db = require('../config/db');
const { sendEmail }    = require('../config/mailer');
const { debitEmail, creditEmail } = require('../utils/emailTemplates');

// ── POST /api/payments/send ──────────────────────────────────
const sendMoney = async (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({ errors: errors.array() });
  }

  const { receiver_email, receiver_username, description } = req.body;
  const amount = parseFloat(req.body.amount);
  const senderId = req.userId;

  if (!receiver_email && !receiver_username) {
    return res.status(400).json({ error: 'Recipient email or username is required.' });
  }

  // Get a dedicated connection for the atomic transaction
  const conn = await db.getConnection();
  try {
    // 1. Find receiver
    let receiverRows = [];
    if (receiver_email) {
      [receiverRows] = await conn.query('SELECT id, full_name, email FROM users WHERE email = ?', [receiver_email]);
    } else {
      [receiverRows] = await conn.query('SELECT id, full_name, email FROM users WHERE username = ?', [receiver_username]);
    }
    
    if (receiverRows.length === 0) {
      return res.status(404).json({ error: 'Recipient not found. Check the details and try again.' });
    }
    const receiver = receiverRows[0];

    // 2. Prevent self-transfer
    if (receiver.id === senderId) {
      return res.status(400).json({ error: 'You cannot send money to yourself.' });
    }

    // ── BEGIN ATOMIC TRANSACTION ─────────────────────────────
    await conn.beginTransaction();

    // 3. Lock sender wallet row and check balance
    const [senderWallet] = await conn.query(
      'SELECT balance FROM wallets WHERE user_id = ? FOR UPDATE',
      [senderId]
    );
    if (senderWallet.length === 0) {
      await conn.rollback();
      return res.status(404).json({ error: 'Sender wallet not found.' });
    }
    const senderBalance = parseFloat(senderWallet[0].balance);
    if (senderBalance < amount) {
      await conn.rollback();
      return res.status(400).json({
        error: `Insufficient funds. Your balance is ₹${senderBalance.toFixed(2)}.`,
      });
    }

    // 4. Deduct from sender
    await conn.query(
      'UPDATE wallets SET balance = balance - ? WHERE user_id = ?',
      [amount, senderId]
    );

    // 5. Add to receiver
    await conn.query(
      'UPDATE wallets SET balance = balance + ? WHERE user_id = ?',
      [amount, receiver.id]
    );

    // 6. Log transaction
    await conn.query(
      `INSERT INTO transactions (sender_id, receiver_id, amount, type, status, description)
       VALUES (?, ?, ?, 'TRANSFER', 'COMPLETED', ?)`,
      [senderId, receiver.id, amount, description || null]
    );

    // ── COMMIT ────────────────────────────────────────────────
    await conn.commit();

    // Fetch updated sender and receiver balances/details for emails
    const [senderData] = await conn.query(
      'SELECT u.full_name, u.email, w.balance FROM users u JOIN wallets w ON u.id = w.user_id WHERE u.id = ?',
      [senderId]
    );
    const [receiverData] = await conn.query(
      'SELECT w.balance FROM wallets w WHERE w.user_id = ?',
      [receiver.id]
    );

    const sData = senderData[0];
    const newSenderBalance = parseFloat(sData.balance);
    const newReceiverBalance = parseFloat(receiverData[0].balance);

    // 7. Send Emails (async)
    const debitHtml = debitEmail({
      full_name: sData.full_name,
      amount,
      receiver_name: receiver.full_name,
      receiver_email: receiver_email,
      description,
      new_balance: newSenderBalance
    });
    sendEmail(sData.email, debitHtml.subject, debitHtml.html);

    const creditHtml = creditEmail({
      full_name: receiver.full_name,
      amount,
      sender_name: sData.full_name,
      sender_email: sData.email,
      description,
      new_balance: newReceiverBalance
    });
    sendEmail(receiver_email, creditHtml.subject, creditHtml.html);

    return res.status(200).json({
      message: `₹${amount.toFixed(2)} sent to ${receiver.full_name} successfully!`,
      balance: newSenderBalance,
    });
  } catch (err) {
    // ── ROLLBACK on any failure ───────────────────────────────
    await conn.rollback();
    console.error('[sendMoney]', err);
    return res.status(500).json({ error: 'Transfer failed. No money was deducted.' });
  } finally {
    conn.release();
  }
};

module.exports = { sendMoney };
