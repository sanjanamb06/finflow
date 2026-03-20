const bcrypt            = require('bcrypt');
const jwt               = require('jsonwebtoken');
const { validationResult } = require('express-validator');
const db                = require('../config/db');
const { sendEmail }     = require('../config/mailer');
const { welcomeEmail }  = require('../utils/emailTemplates');
const { validateEmailDomain } = require('../utils/validateEmail');

// ── POST /api/auth/register ──────────────────────────────────
const register = async (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({ errors: errors.array() });
  }

  const { full_name, email, password, username, account_type = 'PERSONAL', business_name = null } = req.body;

  try {
    // 1. Validate email domain has MX records
    const domainValid = await validateEmailDomain(email);
    if (!domainValid) {
      return res.status(400).json({ error: 'Email domain does not appear to be valid. Please check for typos.' });
    }

    // 2. Check for duplicate email
    const [existing] = await db.query('SELECT id FROM users WHERE email = ?', [email]);
    if (existing.length > 0) {
      return res.status(409).json({ error: 'An account with this email already exists.' });
    }

    // 3. Generate or validate username
    let finalUsername = username?.trim().toLowerCase().replace(/[^a-z0-9_]/g, '') || null;
    if (!finalUsername) {
      // Auto-generate from email prefix + random suffix
      finalUsername = email.split('@')[0].toLowerCase().replace(/[^a-z0-9]/g, '') + Math.floor(Math.random() * 1000);
    }
    // Check if username taken
    const [uExists] = await db.query('SELECT id FROM users WHERE username = ?', [finalUsername]);
    if (uExists.length > 0) {
      finalUsername = finalUsername + Math.floor(Math.random() * 9999);
    }

    // 4. Hash password
    const password_hash = await bcrypt.hash(password, 12);

    // 5. Insert user
    const [userResult] = await db.query(
      'INSERT INTO users (full_name, email, username, password_hash, account_type, business_name) VALUES (?, ?, ?, ?, ?, ?)',
      [full_name, email, finalUsername, password_hash, account_type, business_name]
    );
    const userId = userResult.insertId;

    // 6. Create linked wallet (balance defaults to 0)
    await db.query('INSERT INTO wallets (user_id) VALUES (?)', [userId]);

    // 7. Send Welcome Email (async, don't await so we don't block response)
    const emailData = welcomeEmail({ full_name, account_type });
    sendEmail(email, emailData.subject, emailData.html);

    return res.status(201).json({ message: 'Account created successfully! Please log in.' });
  } catch (err) {
    console.error('[register]', err);
    return res.status(500).json({ error: 'Server error during registration.' });
  }
};

// ── POST /api/auth/login ─────────────────────────────────────
const login = async (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({ errors: errors.array() });
  }

  const { email, password } = req.body;

  try {
    const [rows] = await db.query(
      'SELECT id, full_name, email, username, password_hash, account_type, business_name FROM users WHERE email = ?',
      [email]
    );
    if (rows.length === 0) {
      return res.status(401).json({ error: 'Invalid email or password.' });
    }

    const user = rows[0];

    const isMatch = await bcrypt.compare(password, user.password_hash);
    if (!isMatch) {
      return res.status(401).json({ error: 'Invalid email or password.' });
    }

    const token = jwt.sign(
      { userId: user.id },
      process.env.JWT_SECRET,
      { expiresIn: '24h' }
    );

    return res.status(200).json({
      token,
      user: { 
        id: user.id, 
        full_name: user.full_name, 
        email: user.email, 
        username: user.username,
        account_type: user.account_type,
        business_name: user.business_name 
      },
    });
  } catch (err) {
    console.error('[login]', err);
    return res.status(500).json({ error: 'Server error during login.' });
  }
};

module.exports = { register, login };
