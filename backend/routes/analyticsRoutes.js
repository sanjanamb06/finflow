const { Router } = require('express');
const { verifyToken } = require('../middleware/authMiddleware');
const { getBusinessAnalytics } = require('../controllers/analyticsController');

const router = Router();

router.use(verifyToken);

// Get all analytics data for the business dashboard
router.get('/', getBusinessAnalytics);

module.exports = router;
