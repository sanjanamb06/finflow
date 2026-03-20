const { Router } = require('express');
const { body } = require('express-validator');
const { verifyToken } = require('../middleware/authMiddleware');
const {
  applyForLoan,
  getLoans,
  repayLoan
} = require('../controllers/loanController');

const router = Router();

router.use(verifyToken);

// 1. Apply for a loan (Business only)
router.post(
  '/apply',
  [
    body('amount_requested').isFloat({ min: 1000 }).withMessage('Minimum loan is ₹1000'),
    body('tenure_months').isInt({ min: 3, max: 60 }).withMessage('Tenure between 3 and 60 months'),
    body('purpose').trim().notEmpty().withMessage('Loan purpose is required'),
  ],
  applyForLoan
);

// 2. Get active/past loans for the logged-in user
router.get('/', getLoans);

// 3. Make a repayment toward an active loan
router.post(
  '/:id/repay',
  [
    body('amount').isFloat({ gt: 0 }).withMessage('Repayment must be positive'),
  ],
  repayLoan
);

module.exports = router;
