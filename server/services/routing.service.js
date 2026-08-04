// Category to Department mapping (Indian government departments)
const CATEGORY_DEPARTMENT_MAP = {
  'Road': 'PWD',
  'Water': 'JALBOARD',
  'Electricity': 'DISCOM',
  'Sanitation': 'SANITATION',
  'Drainage': 'DRAINAGE',
  'Infrastructure': 'INFRASTRUCTURE',
  'Parks': 'PARKS',
  'Traffic': 'TRAFFIC',
  'Others': 'OTHERS',
};

const Department = require('../models/Department');

const routeComplaintToDepartment = async (category) => {
  const deptCode = CATEGORY_DEPARTMENT_MAP[category];
  if (!deptCode) return null;
  const dept = await Department.findOne({ code: deptCode, isActive: true });
  return dept || null;
};

module.exports = { routeComplaintToDepartment, CATEGORY_DEPARTMENT_MAP };
