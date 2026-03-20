const { Router } = require('express');
const { body } = require('express-validator');
const { verifyToken } = require('../middleware/authMiddleware');
const {
  createInvoice,
  getInvoices,
  getInvoiceById,
  updateInvoiceStatus,
  payInvoice
} = require('../controllers/invoiceController');

const router = Router();

// Invoices are a protected feature
router.use(verifyToken);

// 1. Create a new invoice
router.post(
  '/',
  [
    body('client_name').trim().notEmpty(),
    body('client_email').isEmail().normalizeEmail(),
    body('due_date').isISO8601(),
    body('items').isArray({ min: 1 }).withMessage('At least one item required'),
    body('items.*.description').trim().notEmpty(),
    body('items.*.quantity').isFloat({ gt: 0 }),
    body('items.*.unit_price').isFloat({ min: 0 }),
  ],
  createInvoice
);

// 2. Get all invoices for the logged-in user (as owner OR client)
router.get('/', getInvoices);

// 3. Get single invoice by ID
router.get('/:id', getInvoiceById);

// 4. Owner updates invoice status (e.g., mark as SENT or CANCELLED)
router.patch(
  '/:id/status',
  [
    body('status').isIn(['DRAFT', 'SENT', 'PAID', 'OVERDUE', 'CANCELLED']),
  ],
  updateInvoiceStatus
);

// 5. Client pays the invoice
router.post('/:id/pay', payInvoice);

module.exports = router;
