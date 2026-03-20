const express     = require('express');
const cors        = require('cors');
const helmet      = require('helmet');
const dotenv      = require('dotenv');
const rateLimit   = require('express-rate-limit');

dotenv.config();

const app = express();

// ── Security Middleware ─────────────────────────────────────
app.use(helmet());
app.use(cors({ origin: 'http://localhost:5173', credentials: true }));
app.use(express.json());

// ── Rate Limiter on Auth Routes ─────────────────────────────
const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 20,
  message: { error: 'Too many requests, please try again later.' },
});

// ── Routes ───────────────────────────────────────────────────
app.use('/api/auth',             authLimiter, require('./routes/authRoutes'));
app.use('/api/wallet',           require('./routes/walletRoutes'));
app.use('/api/payments',         require('./routes/paymentRoutes'));
app.use('/api/payment-requests', require('./routes/paymentRequestRoutes'));
app.use('/api/transactions',     require('./routes/transactionRoutes'));
app.use('/api/invoices',         require('./routes/invoiceRoutes'));
app.use('/api/loans',            require('./routes/loanRoutes'));
app.use('/api/analytics',        require('./routes/analyticsRoutes'));
app.use('/api/users',            require('./routes/userRoutes'));

// ── Health Check ─────────────────────────────────────────────
const db = require('./config/db');
app.get('/api/health', async (req, res) => {
  try {
    await db.query('SELECT 1');
    res.status(200).json({ status: 'OK', message: 'FinFlow API running & DB connected!' });
  } catch (err) {
    res.status(500).json({ status: 'ERROR', message: err.message });
  }
});

// ── 404 Handler ───────────────────────────────────────────────
app.use((req, res) => res.status(404).json({ error: 'Route not found' }));

// ── Global Error Handler ──────────────────────────────────────
app.use((err, req, res, next) => {
  console.error(err.stack);
  res.status(500).json({ error: 'Internal server error' });
});

const PORT = process.env.PORT || 5000;
app.listen(PORT, () => console.log(`✅  FinFlow API running on http://localhost:${PORT}`));