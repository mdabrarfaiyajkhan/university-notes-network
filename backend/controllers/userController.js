const User = require('../models/User');

// @route  GET /api/users/me
const getMyProfile = async (req, res) => {
  res.json(req.user);
};

// @route  PUT /api/users/me
const updateMyProfile = async (req, res) => {
  try {
    const allowedFields = [
      'name',
      'department',
      'bio',
      'studentId',
      'year',
      'semester',
      'teacherId',
      'designation',
    ];

    const updates = {};
    allowedFields.forEach((field) => {
      if (req.body[field] !== undefined) updates[field] = req.body[field];
    });

    const user = await User.findByIdAndUpdate(req.user._id, updates, {
      new: true,
      runValidators: true,
    });

    res.json(user);
  } catch (error) {
    res.status(500).json({ message: 'Failed to update profile', error: error.message });
  }
};

// @route  GET /api/users/:id  (view any public profile)
const getUserById = async (req, res) => {
  try {
    const user = await User.findById(req.params.id).select('-email');
    if (!user) return res.status(404).json({ message: 'User not found' });
    res.json(user);
  } catch (error) {
    res.status(500).json({ message: 'Failed to fetch user', error: error.message });
  }
};

module.exports = { getMyProfile, updateMyProfile, getUserById };
