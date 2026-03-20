const { Router } = require('express');
const { body }   = require('express-validator');
const { verifyToken } = require('../middleware/authMiddleware');
const { getBalance, deposit } = require('../controllers/walletController');

const router = Router();

// All wallet routes require a valid JWT
router.use(verifyToken);

// GET /api/wallet — fetch current user's balance
router.get('/', getBalance);

// POST /api/wallet/deposit — add money to wallet
router.post(
  '/deposit',
  [body('amount').isFloat({ gt: 0 }).withMessage('Amount must be a positive number')],
  deposit
);

module.exports = router;
