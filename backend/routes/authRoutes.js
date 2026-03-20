const { Router } = require('express');
const { body }   = require('express-validator');
const { register, login } = require('../controllers/authController');

const router = Router();

// POST /api/auth/register
router.post(
  '/register',
  [
    body('full_name').trim().notEmpty().withMessage('Full name is required'),
    body('email').isEmail().normalizeEmail().withMessage('Valid email required'),
    body('password')
      .isLength({ min: 8 })
      .withMessage('Password must be at least 8 characters'),
    body('account_type')
      .optional()
      .isIn(['PERSONAL', 'BUSINESS'])
      .withMessage('Invalid account type'),
    body('business_name')
      .if(body('account_type').equals('BUSINESS'))
      .notEmpty()
      .withMessage('Business name is required for business accounts'),
  ],
  register
);

// POST /api/auth/login
router.post(
  '/login',
  [
    body('email').isEmail().normalizeEmail().withMessage('Valid email required'),
    body('password').notEmpty().withMessage('Password is required'),
  ],
  login
);

module.exports = router;
