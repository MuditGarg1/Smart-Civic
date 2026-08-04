const Complaint = require('../models/Complaint');

let counter = 0;

const generateComplaintId = async () => {
  const year = new Date().getFullYear();
  const count = await Complaint.countDocuments();
  const seq = String(count + 1 + counter).padStart(6, '0');
  counter++;
  return `CMP-${year}-${seq}`;
};

module.exports = { generateComplaintId };
