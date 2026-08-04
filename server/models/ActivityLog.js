const mongoose = require('mongoose');

const activityLogSchema = new mongoose.Schema({
  actor: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  actorName: String,
  actorRole: String,
  action: { type: String, required: true },
  target: String,
  targetId: String,
  metadata: mongoose.Schema.Types.Mixed,
  ipAddress: String,
}, { timestamps: true });

module.exports = mongoose.model('ActivityLog', activityLogSchema);
