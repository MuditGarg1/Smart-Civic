const express = require('express');
const router = express.Router();
const { getDepartments, getDepartmentById, createDepartment, updateDepartment, getDepartmentStats } = require('../controllers/department.controller');
const { protect, authorize } = require('../middleware/auth.middleware');

router.get('/', protect, getDepartments);
router.post('/', protect, authorize('super_admin'), createDepartment);
router.get('/:id', protect, getDepartmentById);
router.put('/:id', protect, authorize('super_admin'), updateDepartment);
router.get('/:id/stats', protect, authorize('dept_admin', 'super_admin'), getDepartmentStats);

module.exports = router;
