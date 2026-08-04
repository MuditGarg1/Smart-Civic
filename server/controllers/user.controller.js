const User = require('../models/User');
const Complaint = require('../models/Complaint');

// @desc  Get all users (super admin)
// @route GET /api/users
const getAllUsers = async (req, res, next) => {
  try {
    const { role, department, search, isActive, page = 1, limit = 20 } = req.query;
    const query = {};
    if (role) query.role = role;
    if (department) query.department = department;
    if (isActive !== undefined) query.isActive = isActive === 'true';
    if (search) query.$or = [
      { name: { $regex: search, $options: 'i' } },
      { email: { $regex: search, $options: 'i' } },
      { employeeId: { $regex: search, $options: 'i' } },
    ];

    const total = await User.countDocuments(query);
    const users = await User.find(query)
      .populate('department', 'name code fullName')
      .sort({ createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(Number(limit));

    res.json({ success: true, total, users });
  } catch (err) {
    next(err);
  }
};

// @desc  Get officers by department
// @route GET /api/users/officers
const getOfficers = async (req, res, next) => {
  try {
    const deptId = req.user.role === 'dept_admin' ? (req.user.department?._id || req.user.department) : req.query.department;
    const query = { role: 'officer', isActive: true };
    if (deptId) query.department = deptId;

    const officers = await User.find(query)
      .populate('department', 'name code')
      .select('name email employeeId avgRating resolvedCount complaintsCount department');

    res.json({ success: true, officers });
  } catch (err) {
    next(err);
  }
};

// @desc  Create user (super admin / dept admin for officers)
// @route POST /api/users
const createUser = async (req, res, next) => {
  try {
    const { name, email, password, role, department, phone, employeeId } = req.body;

    // Dept admins can only create officers in their department
    if (req.user.role === 'dept_admin' && role !== 'officer') {
      return res.status(403).json({ success: false, message: 'Dept admin can only create officers' });
    }

    const exists = await User.findOne({ email });
    if (exists) return res.status(400).json({ success: false, message: 'Email already exists' });

    const user = await User.create({ name, email, password, role, department, phone, employeeId });
    const populated = await User.findById(user._id).populate('department', 'name code fullName');
    res.status(201).json({ success: true, user: populated.toJSON() });
  } catch (err) {
    next(err);
  }
};

// @desc  Update user
// @route PUT /api/users/:id
const updateUser = async (req, res, next) => {
  try {
    const { name, phone, department, isActive, employeeId } = req.body;
    const user = await User.findByIdAndUpdate(
      req.params.id,
      { name, phone, department, isActive, employeeId },
      { new: true }
    ).populate('department', 'name code');
    if (!user) return res.status(404).json({ success: false, message: 'User not found' });
    res.json({ success: true, user: user.toJSON() });
  } catch (err) {
    next(err);
  }
};

// @desc  Deactivate user
// @route DELETE /api/users/:id
const deactivateUser = async (req, res, next) => {
  try {
    const user = await User.findByIdAndUpdate(req.params.id, { isActive: false }, { new: true });
    if (!user) return res.status(404).json({ success: false, message: 'User not found' });
    res.json({ success: true, message: 'User deactivated' });
  } catch (err) {
    next(err);
  }
};

module.exports = { getAllUsers, getOfficers, createUser, updateUser, deactivateUser };
