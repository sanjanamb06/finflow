const { Router } = require('express');
const { verifyToken } = require('../middleware/authMiddleware');
const { getHistory }  = require('../controllers/transactionController');

const router = Router();

router.use(verifyToken);

// GET /api/transactions
router.get('/', getHistory);

module.exports = router;
