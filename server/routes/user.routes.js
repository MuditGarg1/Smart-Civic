const express = require('express');
const router = express.Router();
const { getAllUsers, getOfficers, createUser, updateUser, deactivateUser } = require('../controllers/user.controller');
const { protect, authorize } = require('../middleware/auth.middleware');

router.get('/', protect, authorize('super_admin'), getAllUsers);
router.get('/officers', protect, authorize('dept_admin', 'super_admin'), getOfficers);
router.post('/', protect, authorize('super_admin', 'dept_admin'), createUser);
router.put('/:id', protect, authorize('super_admin', 'dept_admin'), updateUser);
router.delete('/:id', protect, authorize('super_admin'), deactivateUser);

module.exports = router;
