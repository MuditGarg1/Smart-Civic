const mongoose = require('mongoose');

const notificationSchema = new mongoose.Schema({
  recipient: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  type: {
    type: String,
    enum: [
      'complaint_submitted', 'complaint_assigned_dept', 'complaint_assigned_officer',
      'complaint_inspection', 'complaint_wip', 'complaint_resolved', 'feedback_requested',
      'complaint_escalated', 'new_complaint_assigned', 'deadline_approaching',
      'complaint_rejected', 'vote_added', 'complaint_verified'
    ],
    required: true,
  },
  title: { type: String, required: true },
  message: { type: String, required: true },
  complaint: { type: mongoose.Schema.Types.ObjectId, ref: 'Complaint' },
  isRead: { type: Boolean, default: false },
  readAt: Date,
}, { timestamps: true });

notificationSchema.index({ recipient: 1, isRead: 1 });

module.exports = mongoose.model('Notification', notificationSchema);
