const mongoose = require('mongoose');

const timelineSchema = new mongoose.Schema({
  status: String,
  message: String,
  updatedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  updatedByName: String,
  timestamp: { type: Date, default: Date.now },
  images: [String],
  remarks: String,
  // Officer note fields (new)
  noteType: {
    type: String,
    enum: ['status_change', 'inspection_update', 'work_progress', 'materials_required', 'estimated_completion', 'final_resolution'],
    default: 'status_change',
  },
  materialsRequired: { type: String },
  estimatedCompletion: { type: Date },
});

const complaintSchema = new mongoose.Schema({
  complaintId: { type: String, unique: true },
  title: { type: String, required: true },
  description: { type: String, required: true },
  category: {
    type: String,
    required: true,
    enum: ['Road', 'Sanitation', 'Water', 'Electricity', 'Drainage', 'Infrastructure', 'Parks', 'Traffic', 'Others'],
  },
  subCategory: { type: String, required: true },
  severity: {
    type: String,
    enum: ['low', 'medium', 'high', 'critical'],
    default: 'medium',
  },
  priority: {
    type: String,
    enum: ['low', 'medium', 'high', 'critical'],
    default: 'medium',
  },
  status: {
    type: String,
    enum: ['pending', 'assigned_dept', 'assigned_officer', 'inspection', 'wip', 'resolved', 'verified', 'rejected', 'escalated'],
    default: 'pending',
  },
  images: [String],
  completionImages: [String],

  location: {
    lat: { type: Number, required: true },
    lng: { type: Number, required: true },
    address: { type: String },
    area: { type: String },
    city: { type: String },
    state: { type: String },
    pincode: { type: String },
  },

  citizen: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  department: { type: mongoose.Schema.Types.ObjectId, ref: 'Department' },
  predictedDepartment: { type: mongoose.Schema.Types.ObjectId, ref: 'Department' },
  aiSummary: { type: String },
  assignedOfficer: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },

  contactPhone: String,

  supportCount: { type: Number, default: 0 },
  votes: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }],

  isDuplicate: { type: Boolean, default: false },
  duplicateOf: { type: mongoose.Schema.Types.ObjectId, ref: 'Complaint' },
  duplicateReports: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Complaint' }],

  isEscalated: { type: Boolean, default: false },
  escalatedAt: Date,
  escalationLevel: { type: Number, default: 0 },

  timeline: [timelineSchema],

  dueDate: { type: Date },
  resolvedAt: Date,
  assignedAt: Date,
  officerAssignedAt: Date,

  rating: { type: Number, min: 1, max: 5 },
  feedback: { type: String },
  feedbackGivenAt: Date,

  adminRemarks: String,
  rejectionReason: String,
}, { timestamps: true });

// Auto-index for geospatial queries
complaintSchema.index({ 'location.lat': 1, 'location.lng': 1 });
complaintSchema.index({ status: 1, department: 1 });
complaintSchema.index({ citizen: 1 });
complaintSchema.index({ assignedOfficer: 1 });
complaintSchema.index({ supportCount: -1 });

module.exports = mongoose.model('Complaint', complaintSchema);
