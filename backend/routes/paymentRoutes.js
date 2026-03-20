const { Router } = require('express');
const { body }   = require('express-validator');
const { verifyToken } = require('../middleware/authMiddleware');
const { sendMoney }   = require('../controllers/paymentController');

const router = Router();

router.use(verifyToken);

// POST /api/payments/send
router.post(
  '/send',
  [
    body('receiver_email').optional({ checkFalsy: true }).isEmail().normalizeEmail().withMessage('Valid receiver email required'),
    body('receiver_username').optional({ checkFalsy: true }).isString().trim(),
    body('amount').isFloat({ gt: 0 }).withMessage('Amount must be a positive number'),
    body('description').optional({ checkFalsy: true }).trim().isLength({ max: 255 }),
  ],
  sendMoney
);

module.exports = router;
