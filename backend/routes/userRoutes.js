const express = require('express');
const router  = express.Router();
const db      = require('../config/db');
const { verifyToken: auth } = require('../middleware/authMiddleware');

// ── GET /api/users/search?q=... ─────────────────────────────
// Debounced user autocomplete for the SendMoney page
router.get('/search', auth, async (req, res) => {
  const q = (req.query.q || '').trim();
  if (q.length < 2) return res.json({ users: [] });

  try {
    const likeQ = `%${q}%`;
    const [rows] = await db.query(
      `SELECT id, full_name, email, username, account_type 
       FROM users 
       WHERE id != ? AND (full_name LIKE ? OR email LIKE ? OR username LIKE ?)
       LIMIT 8`,
      [req.userId, likeQ, likeQ, likeQ]
    );
    return res.json({ users: rows });
  } catch (err) {
    console.error('[userSearch]', err);
    return res.status(500).json({ error: 'Search failed.' });
  }
});

// ── GET /api/users/recent-contacts ──────────────────────────
// Returns up to 6 unique counterparties from recent transactions
router.get('/recent-contacts', auth, async (req, res) => {
  try {
    const [rows] = await db.query(
      `SELECT DISTINCT 
         u.id, u.full_name, u.email, u.username
       FROM transactions t
       JOIN users u ON (
         (t.sender_id = ? AND u.id = t.receiver_id) OR
         (t.receiver_id = ? AND u.id = t.sender_id)
       )
       WHERE t.status = 'COMPLETED'
       ORDER BY t.timestamp DESC
       LIMIT 6`,
      [req.userId, req.userId]
    );
    return res.json({ contacts: rows });
  } catch (err) {
    console.error('[recentContacts]', err);
    return res.status(500).json({ error: 'Failed to load contacts.' });
  }
});

// ── GET /api/users/profile/:username ────────────────────────
// Public profile for passive pay links
router.get('/profile/:username', async (req, res) => {
  try {
    const uname = req.params.username.replace(/^@/, ''); // strip @ if present
    const [rows] = await db.query(
      'SELECT id, full_name, username, account_type, business_name FROM users WHERE username = ?',
      [uname]
    );
    if (rows.length === 0) return res.status(404).json({ error: 'User not found.' });
    return res.json({ user: rows[0] });
  } catch (err) {
    console.error('[getProfile]', err);
    return res.status(500).json({ error: 'Profile lookup failed.' });
  }
});

module.exports = router;
