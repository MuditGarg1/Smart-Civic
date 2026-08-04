const mongoose = require('mongoose');

const departmentSchema = new mongoose.Schema({
  name: { type: String, required: true, unique: true },
  code: {
    type: String,
    required: true,
    unique: true,
    enum: ['PWD', 'JALBOARD', 'DISCOM', 'SANITATION', 'DRAINAGE', 'INFRASTRUCTURE', 'PARKS', 'TRAFFIC', 'OTHERS'],
  },
  fullName: { type: String, required: true },
  description: { type: String },
  headOffice: { type: String },
  contactEmail: { type: String },
  contactPhone: { type: String },
  categories: [{ type: String }],
  isActive: { type: Boolean, default: true },
  stats: {
    totalComplaints: { type: Number, default: 0 },
    pending: { type: Number, default: 0 },
    inProgress: { type: Number, default: 0 },
    resolved: { type: Number, default: 0 },
    avgResolutionDays: { type: Number, default: 0 },
    avgRating: { type: Number, default: 0 },
  },
  colorCode: { type: String, default: '#3B82F6' },
  icon: { type: String, default: '🏛️' },
}, { timestamps: true });

module.exports = mongoose.model('Department', departmentSchema);
