const express = require('express');
const router = express.Router();
const { getSystemAnalytics, getOfficerAnalytics } = require('../controllers/analytics.controller');
const { protect, authorize } = require('../middleware/auth.middleware');

router.get('/system', protect, authorize('super_admin'), getSystemAnalytics);
router.get('/officer/:id', protect, authorize('officer', 'dept_admin', 'super_admin'), getOfficerAnalytics);

module.exports = router;
