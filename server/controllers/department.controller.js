const mongoose = require('mongoose');
const Department = require('../models/Department');
const User = require('../models/User');
const Complaint = require('../models/Complaint');

const toObjectId = (id) => {
  try { return new mongoose.Types.ObjectId(id); } catch { return id; }
};

// @desc  Get all departments
// @route GET /api/departments
const getDepartments = async (req, res, next) => {
  try {
    const departments = await Department.find({ isActive: true });
    res.json({ success: true, departments });
  } catch (err) {
    next(err);
  }
};

// @desc  Get department by ID
// @route GET /api/departments/:id
const getDepartmentById = async (req, res, next) => {
  try {
    const dept = await Department.findById(req.params.id);
    if (!dept) return res.status(404).json({ success: false, message: 'Department not found' });
    const officers = await User.find({ department: dept._id, role: 'officer', isActive: true }, 'name email employeeId avgRating resolvedCount');
    const admins = await User.find({ department: dept._id, role: 'dept_admin', isActive: true }, 'name email');
    res.json({ success: true, department: dept, officers, admins });
  } catch (err) {
    next(err);
  }
};

// @desc  Create department (super admin)
// @route POST /api/departments
const createDepartment = async (req, res, next) => {
  try {
    const dept = await Department.create(req.body);
    res.status(201).json({ success: true, department: dept });
  } catch (err) {
    next(err);
  }
};

// @desc  Update department
// @route PUT /api/departments/:id
const updateDepartment = async (req, res, next) => {
  try {
    const dept = await Department.findById(req.params.id);
    if (!dept) return res.status(404).json({ success: false, message: 'Department not found' });

    // RBAC: dept_admin can only update their own department
    if (req.user.role === 'dept_admin') {
      const userDeptId = req.user.department?._id?.toString() || req.user.department?.toString();
      if (userDeptId !== dept._id.toString()) {
        return res.status(403).json({ success: false, message: 'You can only manage your own department' });
      }
    }

    const updated = await Department.findByIdAndUpdate(req.params.id, req.body, { new: true, runValidators: true });
    res.json({ success: true, department: updated });
  } catch (err) {
    next(err);
  }
};

// @desc  Get department stats
// @route GET /api/departments/:id/stats
const getDepartmentStats = async (req, res, next) => {
  try {
    const deptId = req.params.id === 'mine' ? (req.user.department?._id || req.user.department) : req.params.id;
    const dept = await Department.findById(deptId);
    if (!dept) return res.status(404).json({ success: false, message: 'Not found' });

    // RBAC: dept_admin can only view their own dept stats
    if (req.user.role === 'dept_admin') {
      const userDeptId = req.user.department?._id?.toString() || req.user.department?.toString();
      if (userDeptId && deptId && userDeptId !== deptId.toString()) {
        return res.status(403).json({ success: false, message: 'Not authorized to view other department stats' });
      }
    }

    const [
      total, pending, assigned, inspection, wip, resolved, verified, escalated
    ] = await Promise.all([
      Complaint.countDocuments({ department: deptId }),
      Complaint.countDocuments({ department: deptId, status: 'pending' }),
      Complaint.countDocuments({ department: deptId, status: 'assigned_dept' }),
      Complaint.countDocuments({ department: deptId, status: 'inspection' }),
      Complaint.countDocuments({ department: deptId, status: 'wip' }),
      Complaint.countDocuments({ department: deptId, status: 'resolved' }),
      Complaint.countDocuments({ department: deptId, status: 'verified' }),
      Complaint.countDocuments({ department: deptId, isEscalated: true }),
    ]);

    // Resolved today
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const resolvedToday = await Complaint.countDocuments({
      department: deptId,
      status: { $in: ['resolved', 'verified'] },
      resolvedAt: { $gte: today },
    });

    // Category breakdown
    const deptObjId = toObjectId(deptId);
    const categoryBreakdown = await Complaint.aggregate([
      { $match: { department: deptObjId } },
      { $group: { _id: '$subCategory', count: { $sum: 1 } } },
      { $sort: { count: -1 } }
    ]);

    // Monthly trend (last 6 months)
    const sixMonthsAgo = new Date();
    sixMonthsAgo.setMonth(sixMonthsAgo.getMonth() - 6);
    const monthlyTrend = await Complaint.aggregate([
      { $match: { department: deptObjId, createdAt: { $gte: sixMonthsAgo } } },
      { $group: { _id: { year: { $year: '$createdAt' }, month: { $month: '$createdAt' } }, count: { $sum: 1 } } },
      { $sort: { '_id.year': 1, '_id.month': 1 } }
    ]);

    // Avg rating from resolved complaints
    const ratingAgg = await Complaint.aggregate([
      { $match: { department: deptObjId, rating: { $exists: true, $ne: null } } },
      { $group: { _id: null, avg: { $avg: '$rating' }, count: { $sum: 1 } } }
    ]);

    // Officer performance
    const officerPerf = await Complaint.aggregate([
      { $match: { department: deptObjId, assignedOfficer: { $ne: null } } },
      { $group: { _id: '$assignedOfficer', resolved: { $sum: { $cond: [{ $in: ['$status', ['resolved', 'verified']] }, 1, 0] } }, total: { $sum: 1 }, avgRating: { $avg: '$rating' } } },
      { $lookup: { from: 'users', localField: '_id', foreignField: '_id', as: 'officer' } },
      { $unwind: '$officer' },
      { $project: { name: '$officer.name', resolved: 1, total: 1, avgRating: 1 } },
      { $sort: { resolved: -1 } },
      { $limit: 10 }
    ]);

    res.json({
      success: true,
      stats: { total, pending: pending + assigned, inspection, wip, resolved: resolved + verified, escalated, resolvedToday },
      categoryBreakdown,
      monthlyTrend,
      avgRating: ratingAgg[0]?.avg?.toFixed(1) || 0,
      totalRatings: ratingAgg[0]?.count || 0,
      officerPerformance: officerPerf,
      department: dept,
    });
  } catch (err) {
    next(err);
  }
};

module.exports = { getDepartments, getDepartmentById, createDepartment, updateDepartment, getDepartmentStats };
