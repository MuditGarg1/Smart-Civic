const Complaint = require('../models/Complaint');
const Notification = require('../models/Notification');
const User = require('../models/User');
const ActivityLog = require('../models/ActivityLog');
const { generateComplaintId } = require('../utils/complaintId');
const { routeComplaintToDepartment } = require('../services/routing.service');
const path = require('path');

const createNotification = async (recipientId, type, title, message, complaintId) => {
  try {
    const notif = await Notification.create({ recipient: recipientId, type, title, message, complaint: complaintId });
    return notif;
  } catch (e) {
    console.error('Notification error', e.message);
  }
};
 
// @desc  Create complaint
// @route POST /api/complaints
const createComplaint = async (req, res, next) => {
  try {
    const { title, description, category, subCategory, severity, location, contactPhone } = req.body;
    const locationData = typeof location === 'string' ? JSON.parse(location) : location;

    // Image paths
    const images = req.files ? req.files.map(f => `/uploads/${f.filename}`) : [];

    const complaintId = await generateComplaintId();
    
    // Auto route to department using category mapping (always reliable, no API needed)
    const department = await routeComplaintToDepartment(category);

    // AI Classification & Summarization — run async, don't block complaint creation
    // This saves API quota. The aiSummary is saved in background after complaint is created.
    let aiSummary = '';
    let predictedDepartment = null;


    const complaint = await Complaint.create({
      complaintId,
      title,
      description,
      category,
      subCategory,
      severity: severity || 'medium',
      priority: severity || 'medium',
      location: locationData,
      images,
      citizen: req.user._id,
      department: department?._id || null,
      predictedDepartment: predictedDepartment || null,
      aiSummary: aiSummary || '',
      contactPhone,
      supportCount: 0,
      status: department ? 'assigned_dept' : 'pending',
      timeline: [{
        status: 'pending',
        message: 'Complaint submitted successfully',
        updatedBy: req.user._id,
        updatedByName: req.user.name,
        timestamp: new Date(),
        noteType: 'status_change',
      }, ...(department ? [{
        status: 'assigned_dept',
        message: `Routed to ${department.fullName}`,
        updatedByName: 'System',
        timestamp: new Date(),
        noteType: 'status_change',
      }] : [])],
    });
    
    // ── Run AI enrichment in background (non-blocking) ──────────────────────
    // This does NOT block the response. Runs after complaint is created.
    const { classifyAndSummarizeComplaint, addComplaintToVectorStore } = require('../services/ai.service');
    setImmediate(async () => {
      try {
        const { aiSummary: summary } = await classifyAndSummarizeComplaint(title, description);
        if (summary) {
          await Complaint.findByIdAndUpdate(complaint._id, { aiSummary: summary });
        }
        await addComplaintToVectorStore(complaint);
      } catch (e) {
        console.warn('Background AI enrichment failed (quota or error):', e.message);
      }
    });


    // Update citizen stats
    await User.findByIdAndUpdate(req.user._id, { $inc: { complaintsCount: 1 } });

    // Update dept stats
    if (department) {
      await department.updateOne({ $inc: { 'stats.totalComplaints': 1, 'stats.pending': 1 } });
    }

    // Notify citizen
    await createNotification(req.user._id, 'complaint_submitted',
      '✅ Complaint Submitted',
      `Your complaint ${complaintId} has been submitted and routed to ${department?.name || 'the system'}.`,
      complaint._id
    );

    // Notify dept admins
    if (department) {
      const admins = await User.find({ role: 'dept_admin', department: department._id, isActive: true });
      for (const admin of admins) {
        await createNotification(admin._id, 'complaint_assigned_dept',
          '📋 New Complaint Received',
          `New ${category} complaint: ${title} (${complaintId})`,
          complaint._id
        );
      }
    }

    await ActivityLog.create({ actor: req.user._id, actorName: req.user.name, actorRole: req.user.role, action: 'CREATE_COMPLAINT', target: 'Complaint', targetId: complaint._id.toString(), metadata: { complaintId, category } });

    const populated = await Complaint.findById(complaint._id).populate('citizen', 'name email').populate('department', 'name code fullName').populate('assignedOfficer', 'name email');
    res.status(201).json({ success: true, complaint: populated });

    // Real-time: broadcast new complaint to all map viewers
    const io = req.app.get('io');
    if (io) {
      io.emit('new_complaint', {
        _id: complaint._id,
        complaintId: complaint.complaintId,
        title: complaint.title,
        category: complaint.category,
        status: complaint.status,
        priority: complaint.priority,
        supportCount: 0,
        location: complaint.location,
        images: complaint.images.slice(0, 1),
        createdAt: complaint.createdAt,
      });
    }
  } catch (err) {
    next(err);
  }
};

// @desc  Get complaints (with filters) — role-scoped
// @route GET /api/complaints
const getComplaints = async (req, res, next) => {
  try {
    const { status, category, priority, department, officer, search, city, area, page = 1, limit = 20, sortBy = 'createdAt', order = 'desc' } = req.query;
    const query = {};

    // Role-based filtering
    if (req.user.role === 'citizen') {
      query.citizen = req.user._id;
    } else if (req.user.role === 'officer') {
      query.assignedOfficer = req.user._id;
    } else if (req.user.role === 'dept_admin') {
      query.department = req.user.department?._id || req.user.department;
    }

    if (status) query.status = status;
    if (category) query.category = category;
    if (priority) query.priority = priority;
    if (department && req.user.role === 'super_admin') query.department = department;
    if (officer && req.user.role !== 'officer') query.assignedOfficer = officer;
    if (city) query['location.city'] = { $regex: city, $options: 'i' };
    if (area) query['location.area'] = { $regex: area, $options: 'i' };
    if (search) {
      query.$or = [
        { complaintId: { $regex: search, $options: 'i' } },
        { title: { $regex: search, $options: 'i' } },
        { description: { $regex: search, $options: 'i' } },
      ];
    }

    // Resolve sortBy — support "supportCount" as a valid sort field
    const allowedSort = ['createdAt', 'supportCount', 'priority', 'updatedAt'];
    const resolvedSort = allowedSort.includes(sortBy) ? sortBy : 'createdAt';

    const total = await Complaint.countDocuments(query);
    const complaints = await Complaint.find(query)
      .populate('citizen', 'name email phone')
      .populate('department', 'name code fullName colorCode icon')
      .populate('assignedOfficer', 'name email employeeId')
      .sort({ [resolvedSort]: order === 'desc' ? -1 : 1 })
      .skip((page - 1) * limit)
      .limit(Number(limit));

    res.json({
      success: true,
      count: complaints.length,
      total,
      page: Number(page),
      pages: Math.ceil(total / limit),
      complaints,
    });
  } catch (err) {
    next(err);
  }
};

// @desc  Get ALL public complaints (visible to any authenticated user)
// @route GET /api/complaints/public
const getPublicComplaints = async (req, res, next) => {
  try {
    const { status, category, search, page = 1, limit = 20, sortBy = 'createdAt', order = 'desc' } = req.query;
    const query = { status: { $nin: ['rejected'] } };

    if (status) query.status = status;
    if (category) query.category = category;
    if (search) {
      query.$or = [
        { complaintId: { $regex: search, $options: 'i' } },
        { title: { $regex: search, $options: 'i' } },
        { description: { $regex: search, $options: 'i' } },
      ];
    }

    const allowedSort = ['createdAt', 'supportCount', 'updatedAt'];
    const resolvedSort = allowedSort.includes(sortBy) ? sortBy : 'createdAt';

    const total = await Complaint.countDocuments(query);
    const complaints = await Complaint.find(query)
      .populate('citizen', 'name')
      .populate('department', 'name code fullName colorCode icon')
      .select('-contactPhone -adminRemarks -rejectionReason') // hide sensitive fields
      .sort({ [resolvedSort]: order === 'desc' ? -1 : 1 })
      .skip((page - 1) * limit)
      .limit(Number(limit));

    res.json({
      success: true,
      count: complaints.length,
      total,
      page: Number(page),
      pages: Math.ceil(total / limit),
      complaints,
    });
  } catch (err) {
    next(err);
  }
};

// @desc  Get single complaint
// @route GET /api/complaints/:id
const getComplaintById = async (req, res, next) => {
  try {
    const complaint = await Complaint.findById(req.params.id)
      .populate('citizen', 'name email phone avatar')
      .populate('department', 'name code fullName colorCode icon contactEmail contactPhone')
      .populate('assignedOfficer', 'name email phone employeeId avatar')
      .populate('timeline.updatedBy', 'name role');

    if (!complaint) return res.status(404).json({ success: false, message: 'Complaint not found' });

    // Determine if user has full access
    const isOwner = req.user.role === 'citizen' && complaint.citizen?._id?.toString() === req.user._id.toString();
    const isAssignedOfficer = req.user.role === 'officer' && complaint.assignedOfficer?._id?.toString() === req.user._id.toString();
    const isDeptAdminForThis = req.user.role === 'dept_admin' && (
      req.user.department?._id?.toString() === complaint.department?._id?.toString() ||
      req.user.department?.toString() === complaint.department?.toString()
    );
    const isSuperAdmin = req.user.role === 'super_admin';

    const hasFullAccess = isOwner || isAssignedOfficer || isDeptAdminForThis || isSuperAdmin;

    const complaintData = complaint.toObject();

    // Mask sensitive information if user doesn't have full access
    if (!hasFullAccess) {
      if (complaintData.citizen) {
        delete complaintData.citizen.email;
        delete complaintData.citizen.phone;
      }
      delete complaintData.contactPhone;
      delete complaintData.adminRemarks;
      delete complaintData.rejectionReason;
    }

    res.json({ success: true, complaint: complaintData });
  } catch (err) {
    next(err);
  }
};

// @desc  Update complaint status
// @route PUT /api/complaints/:id/status
const updateStatus = async (req, res, next) => {
  try {
    const { status, remarks, noteType, materialsRequired, estimatedCompletion } = req.body;
    const complaint = await Complaint.findById(req.params.id);
    if (!complaint) return res.status(404).json({ success: false, message: 'Complaint not found' });

    // RBAC: dept_admin must own this department
    if (req.user.role === 'dept_admin') {
      const userDeptId = req.user.department?._id?.toString() || req.user.department?.toString();
      const complaintDeptId = complaint.department?.toString();
      if (userDeptId && complaintDeptId && userDeptId !== complaintDeptId) {
        return res.status(403).json({ success: false, message: 'Not authorized to update complaints from other departments' });
      }
    }

    const prevStatus = complaint.status;
    complaint.status = status;

    // Upload completion images if any
    const newImages = req.files ? req.files.map(f => `/uploads/${f.filename}`) : [];
    if (newImages.length) complaint.completionImages.push(...newImages);

    // Timeline entry
    const statusMessages = {
      inspection: 'Inspection started by field officer',
      wip: 'Work in progress — repair underway',
      resolved: 'Issue resolved by officer',
      rejected: 'Complaint rejected',
      escalated: 'Complaint escalated',
    };

    const entry = {
      status,
      message: statusMessages[status] || `Status updated to ${status}`,
      updatedBy: req.user._id,
      updatedByName: req.user.name,
      timestamp: new Date(),
      remarks,
      images: newImages,
      noteType: noteType || 'status_change',
    };

    if (materialsRequired) entry.materialsRequired = materialsRequired;
    if (estimatedCompletion) entry.estimatedCompletion = new Date(estimatedCompletion);

    complaint.timeline.push(entry);

    if (status === 'resolved') {
      complaint.resolvedAt = new Date();
      await User.findByIdAndUpdate(req.user._id, { $inc: { resolvedCount: 1 } });
    }

    await complaint.save();

    // Notify citizen
    const notifMessages = {
      inspection: 'Inspection has started for your complaint.',
      wip: 'Work has started on your complaint.',
      resolved: 'Your complaint has been resolved! Please rate the service.',
      rejected: 'Your complaint has been rejected.',
    };
    if (notifMessages[status]) {
      await createNotification(complaint.citizen, 'complaint_' + (status === 'wip' ? 'wip' : status),
        `📢 Complaint ${status.toUpperCase()}`,
        `${notifMessages[status]} (${complaint.complaintId})`,
        complaint._id
      );
    }

    const updated = await Complaint.findById(complaint._id)
      .populate('citizen', 'name email')
      .populate('department', 'name code fullName')
      .populate('assignedOfficer', 'name email')
      .populate('timeline.updatedBy', 'name role');

    res.json({ success: true, complaint: updated });

    // Real-time: broadcast status change to all map viewers
    const io = req.app.get('io');
    if (io) {
      io.emit('complaint_updated', {
        _id: complaint._id.toString(),
        status,
        priority: updated.priority,
        latestNote: entry.message,
      });
    }
  } catch (err) {
    next(err);
  }
};

// @desc  Assign complaint to officer
// @route PUT /api/complaints/:id/assign-officer
const assignOfficer = async (req, res, next) => {
  try {
    const { officerId, priority, dueDate } = req.body;
    const complaint = await Complaint.findById(req.params.id);
    if (!complaint) return res.status(404).json({ success: false, message: 'Complaint not found' });

    const officer = await User.findById(officerId).populate('department');
    if (!officer || officer.role !== 'officer') return res.status(400).json({ success: false, message: 'Invalid officer' });

    // RBAC: dept_admin can only assign officers within their own department
    if (req.user.role === 'dept_admin') {
      const userDeptId = req.user.department?._id?.toString() || req.user.department?.toString();
      const officerDeptId = officer.department?._id?.toString() || officer.department?.toString();
      if (userDeptId && officerDeptId && userDeptId !== officerDeptId) {
        return res.status(403).json({ success: false, message: 'You can only assign officers from your own department' });
      }
    }

    complaint.assignedOfficer = officerId;
    complaint.status = 'assigned_officer';
    complaint.officerAssignedAt = new Date();
    if (priority) complaint.priority = priority;
    if (dueDate) complaint.dueDate = new Date(dueDate);

    complaint.timeline.push({
      status: 'assigned_officer',
      message: `Assigned to Officer ${officer.name} (${officer.employeeId || ''})`,
      updatedBy: req.user._id,
      updatedByName: req.user.name,
      timestamp: new Date(),
      noteType: 'status_change',
    });

    await complaint.save();

    // Notify officer
    await createNotification(officerId, 'new_complaint_assigned',
      '📌 New Complaint Assigned',
      `Complaint ${complaint.complaintId} has been assigned to you. Category: ${complaint.category}`,
      complaint._id
    );

    // Notify citizen
    await createNotification(complaint.citizen, 'complaint_assigned_officer',
      '👷 Officer Assigned',
      `Officer ${officer.name} has been assigned to your complaint ${complaint.complaintId}`,
      complaint._id
    );

    const updated = await Complaint.findById(complaint._id)
      .populate('citizen', 'name email')
      .populate('department', 'name code fullName')
      .populate('assignedOfficer', 'name email employeeId');

    res.json({ success: true, complaint: updated });

    // Real-time: broadcast officer assignment
    const io = req.app.get('io');
    if (io) {
      io.emit('complaint_updated', {
        _id: complaint._id.toString(),
        status: 'assigned_officer',
        assignedOfficer: { name: officer.name },
      });
    }
  } catch (err) {
    next(err);
  }
};

// @desc  Update priority
// @route PUT /api/complaints/:id/priority
const updatePriority = async (req, res, next) => {
  try {
    const { priority } = req.body;
    const complaint = await Complaint.findByIdAndUpdate(req.params.id, { priority }, { new: true });
    if (!complaint) return res.status(404).json({ success: false, message: 'Complaint not found' });
    res.json({ success: true, complaint });
  } catch (err) {
    next(err);
  }
};

// @desc  Toggle support/vote on complaint (any authenticated user)
// @route POST /api/complaints/:id/vote
const voteComplaint = async (req, res, next) => {
  try {
    const complaint = await Complaint.findById(req.params.id);
    if (!complaint) return res.status(404).json({ success: false, message: 'Complaint not found' });

    const userId = req.user._id;
    const alreadyVoted = complaint.votes.some(v => v.toString() === userId.toString());

    if (alreadyVoted) {
      // Toggle OFF — remove vote
      complaint.votes = complaint.votes.filter(v => v.toString() !== userId.toString());
    } else {
      // Toggle ON — add vote
      complaint.votes.push(userId);

      // Auto-escalate priority if support crosses thresholds
      const newCount = complaint.votes.length;
      if (newCount >= 50 && complaint.priority !== 'critical') complaint.priority = 'critical';
      else if (newCount >= 20 && complaint.priority === 'low') complaint.priority = 'medium';
      else if (newCount >= 10 && complaint.priority === 'medium') complaint.priority = 'high';
    }

    complaint.supportCount = complaint.votes.length;
    await complaint.save();

    // Real-time: broadcast support count update to ALL connected clients
    const io = req.app.get('io');
    if (io) {
      io.emit('support_updated', {
        _id: complaint._id.toString(),
        supportCount: complaint.supportCount,
        priority: complaint.priority,
      });
    }

    res.json({
      success: true,
      supportCount: complaint.supportCount,
      hasVoted: !alreadyVoted,
      priority: complaint.priority,
    });
  } catch (err) {
    next(err);
  }
};

// @desc  Submit feedback/rating after resolution
// @route POST /api/complaints/:id/feedback
const submitFeedback = async (req, res, next) => {
  try {
    const { rating, feedback } = req.body;
    const complaint = await Complaint.findById(req.params.id);
    if (!complaint) return res.status(404).json({ success: false, message: 'Complaint not found' });
    if (complaint.citizen.toString() !== req.user._id.toString()) return res.status(403).json({ success: false, message: 'Not authorized' });
    if (complaint.status !== 'resolved' && complaint.status !== 'verified') return res.status(400).json({ success: false, message: 'Complaint must be resolved first' });

    complaint.rating = rating;
    complaint.feedback = feedback;
    complaint.status = 'verified';
    complaint.feedbackGivenAt = new Date();
    complaint.timeline.push({
      status: 'verified',
      message: `Citizen verified resolution with rating ${rating}/5`,
      updatedByName: req.user.name,
      timestamp: new Date(),
      noteType: 'final_resolution',
    });
    await complaint.save();

    // Update officer rating
    if (complaint.assignedOfficer) {
      const officer = await User.findById(complaint.assignedOfficer);
      if (officer) {
        const total = officer.totalRatings + 1;
        const avg = ((officer.avgRating * officer.totalRatings) + rating) / total;
        await User.findByIdAndUpdate(complaint.assignedOfficer, { avgRating: avg, totalRatings: total });
      }
    }

    res.json({ success: true, message: 'Feedback submitted. Thank you!' });
  } catch (err) {
    next(err);
  }
};

// @desc  Get heatmap data
// @route GET /api/complaints/heatmap
const getHeatmapData = async (req, res, next) => {
  try {
    const complaints = await Complaint.find({}, 'location.lat location.lng priority status category').lean();
    res.json({ success: true, data: complaints });
  } catch (err) {
    next(err);
  }
};

// @desc  Nearby complaints (duplicate detection)
// @route GET /api/complaints/nearby
const getNearbyComplaints = async (req, res, next) => {
  try {
    const { lat, lng, radius = 0.5, category } = req.query;
    if (!lat || !lng) return res.status(400).json({ success: false, message: 'lat and lng required' });

    const latDelta = Number(radius) / 111;
    const lngDelta = Number(radius) / (111 * Math.cos((Number(lat) * Math.PI) / 180));

    const query = {
      'location.lat': { $gte: Number(lat) - latDelta, $lte: Number(lat) + latDelta },
      'location.lng': { $gte: Number(lng) - lngDelta, $lte: Number(lng) + lngDelta },
      status: { $nin: ['verified', 'rejected'] },
    };
    if (category) query.category = category;

    const nearby = await Complaint.find(query)
      .populate('citizen', 'name')
      .populate('department', 'name code')
      .limit(10);

    res.json({ success: true, count: nearby.length, complaints: nearby });
  } catch (err) {
    next(err);
  }
};

// @desc  Lightweight map data — only geo fields for fast map load
// @route GET /api/complaints/map
const getMapData = async (req, res, next) => {
  try {
    const { status, category, department, dateRange, showResolved } = req.query;
    const query = {};

    // Public map: hide resolved/verified unless admin or showResolved flag
    const isAdmin = ['super_admin', 'dept_admin', 'officer'].includes(req.user?.role);
    if (!isAdmin && showResolved !== 'true') {
      query.status = { $nin: ['verified', 'rejected', 'resolved'] };
    }

    if (status) query.status = status;
    if (category) query.category = category;
    if (department) query.department = department;

    // Date range filter
    if (dateRange) {
      const days = Number(dateRange);
      if (!isNaN(days) && days > 0) {
        query.createdAt = { $gte: new Date(Date.now() - days * 24 * 60 * 60 * 1000) };
      }
    }

    const complaints = await Complaint.find(query)
      .select('complaintId title category status priority supportCount votes location images completionImages department assignedOfficer createdAt resolvedAt dueDate timeline')
      .populate('department', 'name code colorCode icon')
      .populate('assignedOfficer', 'name employeeId')
      .limit(2000)
      .lean();

    res.json({ success: true, count: complaints.length, complaints });
  } catch (err) {
    next(err);
  }
};

module.exports = {
  createComplaint, getComplaints, getPublicComplaints, getComplaintById, getMapData,
  updateStatus, assignOfficer, updatePriority,
  voteComplaint, submitFeedback, getHeatmapData, getNearbyComplaints,
};
