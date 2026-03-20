const db = require('../config/db');

// ── GET /api/transactions ────────────────────────────────────
const getHistory = async (req, res) => {
  try {
    const [rows] = await db.query(
      `SELECT
         t.id,
         t.amount,
         t.type,
         t.status,
         t.description,
         t.timestamp,
         s.id        AS sender_id,
         s.full_name AS sender_name,
         s.email     AS sender_email,
         r.id        AS receiver_id,
         r.full_name AS receiver_name,
         r.email     AS receiver_email
       FROM transactions t
       LEFT JOIN users s ON t.sender_id   = s.id
       LEFT JOIN users r ON t.receiver_id = r.id
       WHERE t.sender_id = ? OR t.receiver_id = ?
       ORDER BY t.timestamp DESC
       LIMIT 50`,
      [req.userId, req.userId]
    );

    // Annotate each transaction from this user's perspective
    const history = rows.map((tx) => ({
      id:          tx.id,
      amount:      parseFloat(tx.amount),
      type:        tx.type,
      status:      tx.status,
      description: tx.description,
      timestamp:   tx.timestamp,
      direction:   tx.type === 'DEPOSIT' ? 'CREDIT' : tx.sender_id === req.userId ? 'DEBIT' : 'CREDIT',
      counterparty:
        tx.type === 'DEPOSIT'
          ? null
          : tx.sender_id === req.userId
          ? { name: tx.receiver_name, email: tx.receiver_email }
          : { name: tx.sender_name, email: tx.sender_email },
    }));

    return res.status(200).json({ transactions: history });
  } catch (err) {
    console.error('[getHistory]', err);
    return res.status(500).json({ error: 'Could not fetch transaction history.' });
  }
};

module.exports = { getHistory };
