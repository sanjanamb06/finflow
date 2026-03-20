const { Router } = require('express');
const { body, param } = require('express-validator');
const { verifyToken } = require('../middleware/authMiddleware');
const {
  createRequest,
  getRequestDetails,
  payRequest,
  getSentRequests
} = require('../controllers/paymentRequestController');

const router = Router();

// ── Public Routes ──────────────────────────────────────────────
// This endpoint doesn't need auth because the payer might just be viewing the link
router.get('/pay/:token', getRequestDetails);

// ── Protected Routes ───────────────────────────────────────────
router.use(verifyToken);

// Create a new request and email the payer
router.post(
  '/',
  [
    body('payer_email').isEmail().normalizeEmail().withMessage('Valid payer email required'),
    body('amount').isFloat({ gt: 0 }).withMessage('Amount must be positive'),
    body('description').optional().trim().isLength({ max: 255 }),
  ],
  createRequest
);

// Pay a request (the payer must be logged in to actually send the money)
router.post('/pay/:token', payRequest);

// List all requests sent by the current user
router.get('/', getSentRequests);

module.exports = router;
