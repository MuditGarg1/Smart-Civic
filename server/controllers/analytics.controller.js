const mongoose = require('mongoose');
const Complaint = require('../models/Complaint');
const User = require('../models/User');
const Department = require('../models/Department');

// @desc  System-wide analytics (super admin)
// @route GET /api/analytics/system
const getSystemAnalytics = async (req, res, next) => {
  try {
    const [total, pending, wip, resolved, verified, escalated, citizens, officers, deptAdmins, departments] = await Promise.all([
      Complaint.countDocuments(),
      Complaint.countDocuments({ status: { $in: ['pending', 'assigned_dept', 'assigned_officer'] } }),
      Complaint.countDocuments({ status: 'wip' }),
      Complaint.countDocuments({ status: 'resolved' }),
      Complaint.countDocuments({ status: 'verified' }),
      Complaint.countDocuments({ isEscalated: true }),
      User.countDocuments({ role: 'citizen', isActive: true }),
      User.countDocuments({ role: 'officer', isActive: true }),
      User.countDocuments({ role: 'dept_admin', isActive: true }),
      Department.countDocuments({ isActive: true }),
    ]);

    // Category breakdown
    const categoryBreakdown = await Complaint.aggregate([
      { $group: { _id: '$category', count: { $sum: 1 } } },
      { $sort: { count: -1 } }
    ]);

    // Department performance
    const deptPerf = await Complaint.aggregate([
      { $match: { department: { $ne: null } } },
      { $group: {
        _id: '$department',
        total: { $sum: 1 },
        resolved: { $sum: { $cond: [{ $in: ['$status', ['resolved', 'verified']] }, 1, 0] } },
        avgRating: { $avg: '$rating' }
      }},
      { $lookup: { from: 'departments', localField: '_id', foreignField: '_id', as: 'dept' } },
      { $unwind: '$dept' },
      { $project: { name: '$dept.name', code: '$dept.code', total: 1, resolved: 1, avgRating: 1, resolutionRate: { $multiply: [{ $divide: ['$resolved', '$total'] }, 100] } } },
      { $sort: { total: -1 } }
    ]);

    // Most active department (highest total complaints)
    const mostActiveDept = deptPerf.length > 0 ? deptPerf[0] : null;

    // Monthly trend (last 12 months)
    const twelveMonthsAgo = new Date();
    twelveMonthsAgo.setMonth(twelveMonthsAgo.getMonth() - 12);
    const monthlyTrend = await Complaint.aggregate([
      { $match: { createdAt: { $gte: twelveMonthsAgo } } },
      { $group: { _id: { year: { $year: '$createdAt' }, month: { $month: '$createdAt' } }, count: { $sum: 1 } } },
      { $sort: { '_id.year': 1, '_id.month': 1 } }
    ]);

    // Most reported cities
    const topCities = await Complaint.aggregate([
      { $group: { _id: '$location.city', count: { $sum: 1 } } },
      { $sort: { count: -1 } },
      { $limit: 10 }
    ]);

    // Status breakdown
    const statusBreakdown = await Complaint.aggregate([
      { $group: { _id: '$status', count: { $sum: 1 } } }
    ]);

    // Avg rating
    const ratingAgg = await Complaint.aggregate([
      { $match: { rating: { $exists: true, $ne: null } } },
      { $group: { _id: null, avg: { $avg: '$rating' } } }
    ]);

    // Recent escalated
    const recentEscalated = await Complaint.find({ isEscalated: true, status: { $nin: ['resolved', 'verified'] } })
      .populate('department', 'name code')
      .populate('citizen', 'name')
      .sort({ escalatedAt: -1 })
      .limit(5);

    // Most supported complaint
    const mostSupported = await Complaint.findOne({ status: { $nin: ['rejected'] } })
      .populate('department', 'name code')
      .populate('citizen', 'name')
      .sort({ supportCount: -1 })
      .select('complaintId title supportCount status department citizen location category');

    res.json({
      success: true,
      summary: {
        total, pending, wip,
        resolved: resolved + verified,
        escalated, citizens, officers, deptAdmins, departments,
        resolutionRate: total > 0 ? (((resolved + verified) / total) * 100).toFixed(1) : 0
      },
      categoryBreakdown,
      deptPerformance: deptPerf,
      mostActiveDept,
      mostSupported,
      monthlyTrend,
      topCities,
      statusBreakdown,
      avgRating: ratingAgg[0]?.avg?.toFixed(1) || 0,
      recentEscalated,
    });
  } catch (err) {
    next(err);
  }
};

// @desc  Officer analytics
// @route GET /api/analytics/officer/:id
const getOfficerAnalytics = async (req, res, next) => {
  try {
    const officerId = req.params.id === 'mine' ? req.user._id : req.params.id;
    const officer = await User.findById(officerId);
    if (!officer) return res.status(404).json({ success: false, message: 'Officer not found' });

    const [total, inspection, wip, resolved, verified] = await Promise.all([
      Complaint.countDocuments({ assignedOfficer: officerId }),
      Complaint.countDocuments({ assignedOfficer: officerId, status: 'inspection' }),
      Complaint.countDocuments({ assignedOfficer: officerId, status: 'wip' }),
      Complaint.countDocuments({ assignedOfficer: officerId, status: 'resolved' }),
      Complaint.countDocuments({ assignedOfficer: officerId, status: 'verified' }),
    ]);

    // Pending = assigned but not yet in any active/resolved state
    const pending = await Complaint.countDocuments({ assignedOfficer: officerId, status: 'assigned_officer' });

    // Avg resolution time (in hours) for resolved complaints
    const officerObjId = typeof officerId === 'string' ? new mongoose.Types.ObjectId(officerId) : officerId;
    const resolutionTimeAgg = await Complaint.aggregate([
      {
        $match: {
          assignedOfficer: officerObjId,
          resolvedAt: { $exists: true, $ne: null },
          officerAssignedAt: { $exists: true, $ne: null },
        }
      },
      {
        $group: {
          _id: null,
          avgHours: {
            $avg: {
              $divide: [{ $subtract: ['$resolvedAt', '$officerAssignedAt'] }, 1000 * 60 * 60]
            }
          }
        }
      }
    ]);

    const avgResolutionHours = resolutionTimeAgg[0]?.avgHours
      ? Math.round(resolutionTimeAgg[0].avgHours * 10) / 10
      : null;

    const recentComplaints = await Complaint.find({ assignedOfficer: officerId })
      .populate('department', 'name code')
      .sort({ createdAt: -1 })
      .limit(10);

    res.json({
      success: true,
      officer: { name: officer.name, employeeId: officer.employeeId, avgRating: officer.avgRating, totalRatings: officer.totalRatings },
      stats: {
        total,
        active: inspection + wip,
        resolved: resolved + verified,
        pending,
        avgResolutionHours,
      },
      recentComplaints,
    });
  } catch (err) {
    next(err);
  }
};

module.exports = { getSystemAnalytics, getOfficerAnalytics };
