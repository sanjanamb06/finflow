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

// ── GET /api/analytics ──────────────────────────────────────────
const getBusinessAnalytics = async (req, res) => {
  const userId = req.userId;

  try {
    await assertBusiness(userId);
  } catch (err) {
    return res.status(403).json({ error: 'Analytics are restricted to Business accounts.' });
  }

  try {
    // 1. Total Sent / Received All Time
    const [sentRows] = await db.query(
      `SELECT SUM(amount) AS total_sent FROM transactions WHERE sender_id = ? AND status = 'COMPLETED'`,
      [userId]
    );
    const [receivedRows] = await db.query(
      `SELECT SUM(amount) AS total_received FROM transactions WHERE receiver_id = ? AND status = 'COMPLETED'`,
      [userId]
    );

    // 2. Outstanding Invoices (Money owed to this business)
    const [invoiceRows] = await db.query(
      `SELECT SUM(total_amount) AS outstanding_invoices 
       FROM invoices 
       WHERE owner_id = ? AND status IN ('SENT', 'OVERDUE')`,
      [userId]
    );

    // 2b. Transaction count
    const [countRows] = await db.query(
      `SELECT COUNT(*) AS tx_count FROM transactions WHERE (sender_id = ? OR receiver_id = ?) AND status = 'COMPLETED'`,
      [userId, userId]
    );

    // 3. Monthly Volume (Last 6 Months) for Charting
    // We group transactions where the user was the sender OR receiver.
    const [monthlyRows] = await db.query(
      `SELECT 
         DATE_FORMAT(timestamp, '%Y-%m') AS month,
         SUM(CASE WHEN sender_id = ? THEN amount ELSE 0 END) AS volume_out,
         SUM(CASE WHEN receiver_id = ? THEN amount ELSE 0 END) AS volume_in
       FROM transactions
       WHERE (sender_id = ? OR receiver_id = ?)
         AND status = 'COMPLETED'
         AND timestamp >= DATE_SUB(CURRENT_DATE(), INTERVAL 6 MONTH)
       GROUP BY DATE_FORMAT(timestamp, '%Y-%m')
       ORDER BY month ASC`,
      [userId, userId, userId, userId]
    );

    return res.status(200).json({
      summary: {
        total_sent: parseFloat(sentRows[0].total_sent || 0),
        total_received: parseFloat(receivedRows[0].total_received || 0),
        outstanding_invoices: parseFloat(invoiceRows[0].outstanding_invoices || 0),
        transaction_count: parseInt(countRows[0].tx_count || 0),
      },
      monthly: monthlyRows.map(m => ({
        month: m.month,
        volume_in: parseFloat(m.volume_in),
        volume_out: parseFloat(m.volume_out)
      }))
    });

  } catch (err) {
    console.error('[getBusinessAnalytics]', err);
    return res.status(500).json({ error: 'Failed to fetch analytics.' });
  }
};

module.exports = { getBusinessAnalytics };
