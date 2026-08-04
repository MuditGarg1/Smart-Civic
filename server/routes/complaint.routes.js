const express = require('express');
const router = express.Router();
const {
  createComplaint, getComplaints, getPublicComplaints, getComplaintById, getMapData,
  updateStatus, assignOfficer, updatePriority,
  voteComplaint, submitFeedback, getHeatmapData, getNearbyComplaints
} = require('../controllers/complaint.controller');
const { protect, authorize } = require('../middleware/auth.middleware');
const upload = require('../middleware/upload.middleware');

router.get('/heatmap', protect, getHeatmapData);
router.get('/nearby', protect, getNearbyComplaints);
router.get('/map', protect, getMapData);
// Public complaints feed — accessible to all authenticated users
router.get('/public', protect, getPublicComplaints);
router.get('/', protect, getComplaints);
router.post('/', protect, authorize('citizen'), upload.array('images', 5), createComplaint);
router.get('/:id', protect, getComplaintById);
router.put('/:id/status', protect, authorize('officer', 'dept_admin', 'super_admin'), upload.array('images', 5), updateStatus);
router.put('/:id/assign-officer', protect, authorize('dept_admin', 'super_admin'), assignOfficer);
router.put('/:id/priority', protect, authorize('dept_admin', 'super_admin'), updatePriority);
// Vote open to all authenticated users (not just citizens)
router.post('/:id/vote', protect, voteComplaint);
router.post('/:id/feedback', protect, authorize('citizen'), submitFeedback);

module.exports = router;
