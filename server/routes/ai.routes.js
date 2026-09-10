const express = require('express');
const router = express.Router();
const { checkDuplicates, chatWithAssistant, autoFillCategory, getInsights } = require('../controllers/ai.controller');
const { protect } = require('../middleware/auth.middleware');

router.post('/check-duplicates', protect, checkDuplicates);
router.post('/autofill', protect, autoFillCategory);
router.post('/chat', protect, chatWithAssistant);
router.get('/insights', protect, getInsights);

module.exports = router;
