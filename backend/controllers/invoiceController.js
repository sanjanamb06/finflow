const { validationResult } = require('express-validator');
const db = require('../config/db');
const { sendEmail } = require('../config/mailer');
const { invoiceSentEmail, creditEmail, debitEmail } = require('../utils/emailTemplates');

/**
 * Helper to assert the user is a BUSINESS account.
 */
const assertBusiness = async (userId) => {
  const [rows] = await db.query('SELECT account_type, business_name FROM users WHERE id = ?', [userId]);
  if (!rows[0] || rows[0].account_type !== 'BUSINESS') {
    throw new Error('ONLY_BUSINESS');
  }
  return rows[0];
};

// ── 1. Create Invoice ──────────────────────────────────────────
const createInvoice = async (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) return res.status(400).json({ errors: errors.array() });

  const ownerId = req.userId;
  const { client_name, client_email, due_date, notes, items } = req.body;

  let ownerInfo;
  try {
    ownerInfo = await assertBusiness(ownerId);
  } catch (err) {
    return res.status(403).json({ error: 'Invoicing is restricted to Business accounts.' });
  }

  // Calculate total
  const totalAmount = items.reduce((sum, item) => sum + (item.quantity * item.unit_price), 0);

  const conn = await db.getConnection();
  try {
    await conn.beginTransaction();

    // Insert Invoice
    const [invResult] = await conn.query(
      `INSERT INTO invoices (owner_id, client_name, client_email, due_date, status, notes, total_amount)
       VALUES (?, ?, ?, ?, 'SENT', ?, ?)`,
      [ownerId, client_name, client_email, due_date, notes || null, totalAmount]
    );
    const invoiceId = invResult.insertId;

    // Insert Items
    const itemValues = items.map(i => [invoiceId, i.description, i.quantity, i.unit_price]);
    await conn.query(
      `INSERT INTO invoice_items (invoice_id, description, quantity, unit_price) VALUES ?`,
      [itemValues]
    );

    await conn.commit();

    // Fire email to client containing the itemized invoice (async)
    // We optionally include a standard public payment link approach but for now
    // the invoice acts as a record and client pays inside the app.
    const emailData = invoiceSentEmail({
      client_name,
      business_name: ownerInfo.business_name || 'FinFlow Business',
      invoice_id: invoiceId,
      total_amount: totalAmount,
      due_date,
      items
    });
    sendEmail(client_email, emailData.subject, emailData.html);

    return res.status(201).json({ message: 'Invoice created and sent successfully.', id: invoiceId });
  } catch (err) {
    await conn.rollback();
    console.error('[createInvoice]', err);
    return res.status(500).json({ error: 'Failed to create invoice.' });
  } finally {
    conn.release();
  }
};

// ── 2. Get Invoices ────────────────────────────────────────────
const getInvoices = async (req, res) => {
  try {
    // User can see invoices they own (Business) OR invoices sent to their email
    const [user] = await db.query('SELECT email FROM users WHERE id = ?', [req.userId]);
    const userEmail = user[0].email;

    const [rows] = await db.query(
      `SELECT i.*, u.business_name AS owner_business_name 
       FROM invoices i
       JOIN users u ON i.owner_id = u.id
       WHERE i.owner_id = ? OR i.client_email = ?
       ORDER BY i.created_at DESC`,
      [req.userId, userEmail]
    );

    return res.status(200).json({ invoices: rows });
  } catch (err) {
    console.error('[getInvoices]', err);
    return res.status(500).json({ error: 'Failed to fetch invoices.' });
  }
};

// ── 3. Get Invoice By ID ───────────────────────────────────────
const getInvoiceById = async (req, res) => {
  const { id } = req.params;

  try {
    const [invRows] = await db.query(
      `SELECT i.*, u.business_name AS owner_business_name 
       FROM invoices i
       JOIN users u ON i.owner_id = u.id
       WHERE i.id = ?`,
      [id]
    );
    if (invRows.length === 0) return res.status(404).json({ error: 'Invoice not found.' });

    const invoice = invRows[0];
    
    // Auth check: Is owner OR matches logged in user email
    const [user] = await db.query('SELECT email FROM users WHERE id = ?', [req.userId]);
    if (invoice.owner_id !== req.userId && invoice.client_email !== user[0].email) {
      return res.status(403).json({ error: 'Not authorized to view this invoice.' });
    }

    const [items] = await db.query('SELECT * FROM invoice_items WHERE invoice_id = ?', [id]);
    invoice.items = items;

    return res.status(200).json({ invoice });
  } catch (err) {
    console.error('[getInvoiceById]', err);
    return res.status(500).json({ error: 'Failed to fetch invoice details.' });
  }
};

// ── 4. Update Status (Manual mark as paid/cancelled) ───────────
const updateInvoiceStatus = async (req, res) => {
  const { id } = req.params;
  const { status } = req.body;

  try {
    const [invRows] = await db.query('SELECT owner_id FROM invoices WHERE id = ?', [id]);
    if (invRows.length === 0) return res.status(404).json({ error: 'Invoice not found.' });
    if (invRows[0].owner_id !== req.userId) {
      return res.status(403).json({ error: 'Only the issuer can update the status.' });
    }

    await db.query('UPDATE invoices SET status = ? WHERE id = ?', [status, id]);
    return res.status(200).json({ message: `Invoice marked as ${status}.` });
  } catch (err) {
    return res.status(500).json({ error: 'Failed to update status.' });
  }
};

// ── 5. Pay Invoice via Wallet ──────────────────────────────────
const payInvoice = async (req, res) => {
  const { id } = req.params;
  const payerId = req.userId;

  const conn = await db.getConnection();
  try {
    await conn.beginTransaction();

    const [invRows] = await conn.query(
      `SELECT i.*, u.full_name AS owner_name, u.email AS owner_email, u.business_name
       FROM invoices i JOIN users u ON i.owner_id = u.id 
       WHERE i.id = ? FOR UPDATE`,
      [id]
    );
    if (invRows.length === 0) throw new Error('NOT_FOUND');
    const inv = invRows[0];

    if (inv.status === 'PAID') throw new Error('ALREADY_PAID');
    if (inv.status === 'CANCELLED') throw new Error('CANCELLED');
    if (payerId === inv.owner_id) throw new Error('SELF_PAY');

    // Get Payer email
    const [payerUserRows] = await conn.query('SELECT email, full_name FROM users WHERE id = ?', [payerId]);
    if (payerUserRows[0].email !== inv.client_email) {
       // Optional: We could restrict to only the exact email, but anyone logged in can pay it for them
    }
    const payerUser = payerUserRows[0];

    const amount = parseFloat(inv.total_amount);

    // Lock payer wallet
    const [payerWallet] = await conn.query('SELECT balance FROM wallets WHERE user_id = ? FOR UPDATE', [payerId]);
    if (payerWallet.length === 0) throw new Error('NO_WALLET');
    const payerBal = parseFloat(payerWallet[0].balance);
    if (payerBal < amount) throw new Error('INSUFFICIENT_FUNDS');

    // 1. Deduct Payer
    await conn.query('UPDATE wallets SET balance = balance - ? WHERE user_id = ?', [amount, payerId]);
    
    // 2. Credit Owner
    await conn.query('UPDATE wallets SET balance = balance + ? WHERE user_id = ?', [amount, inv.owner_id]);

    // 3. Log Transaction
    await conn.query(
      `INSERT INTO transactions (sender_id, receiver_id, amount, type, status, description)
       VALUES (?, ?, ?, 'TRANSFER', 'COMPLETED', ?)`,
      [payerId, inv.owner_id, amount, `Paid Invoice #${inv.id}`]
    );

    // 4. Mark Paid
    await conn.query('UPDATE invoices SET status = "PAID" WHERE id = ?', [inv.id]);

    await conn.commit();

    // 5. Fire transaction emails (async)
    // Debit to Payer
    const debitHtml = debitEmail({
      full_name: payerUser.full_name,
      amount,
      receiver_name: inv.business_name,
      receiver_email: inv.owner_email,
      description: `Invoice #${inv.id}`,
      new_balance: payerBal - amount
    });
    sendEmail(payerUser.email, debitHtml.subject, debitHtml.html);

    // Credit to Owner
    const [ownerWallet] = await db.query('SELECT balance FROM wallets WHERE user_id = ?', [inv.owner_id]);
    const creditHtml = creditEmail({
      full_name: inv.owner_name,
      amount,
      sender_name: payerUser.full_name,
      sender_email: payerUser.email,
      description: `Payment for Invoice #${inv.id}`,
      new_balance: parseFloat(ownerWallet[0].balance)
    });
    sendEmail(inv.owner_email, creditHtml.subject, creditHtml.html);

    return res.status(200).json({ message: `Invoice #${inv.id} paid successfully!` });
  } catch (err) {
    await conn.rollback();
    console.error('[payInvoice]', err.message);
    const statusMap = {
      NOT_FOUND: [404, 'Invoice not found.'],
      ALREADY_PAID: [400, 'This invoice is already paid.'],
      CANCELLED: [400, 'This invoice was cancelled.'],
      SELF_PAY: [400, 'You cannot pay your own invoice.'],
      NO_WALLET: [404, 'Wallet not found.'],
      INSUFFICIENT_FUNDS: [400, 'Insufficient wallet balance to pay this invoice.']
    };
    if (statusMap[err.message]) {
      return res.status(statusMap[err.message][0]).json({ error: statusMap[err.message][1] });
    }
    return res.status(500).json({ error: 'Payment failed.' });
  } finally {
    conn.release();
  }
};

module.exports = { createInvoice, getInvoices, getInvoiceById, updateInvoiceStatus, payInvoice };
