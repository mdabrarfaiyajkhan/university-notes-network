
const mongoose = require('mongoose');
const User = require('../models/User');

// GET /api/users/me
const getMyProfile = async (req, res) => {
  res.json(req.user);
};

// PUT /api/users/me
const updateMyProfile = async (req, res) => {
  try {
    const commonFields = ['name', 'department', 'bio'];

    const roleFields = {
      student: ['studentId', 'year', 'semester'],
      teacher: ['teacherId', 'designation'],
      admin: [],
    };

    const allowedFields = [
      ...commonFields,
      ...(roleFields[req.user.role] || []),
    ];

    const updates = {};

    allowedFields.forEach((field) => {
      if (req.body[field] !== undefined) {
        updates[field] = req.body[field];
      }
    });

    if (Object.keys(updates).length === 0) {
      return res.status(400).json({
        message: 'No valid profile fields provided',
      });
    }

    const user = await User.findById(req.user._id);

    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }

    Object.assign(user, updates);
    await user.save();

    res.json(user);
  } catch (error) {
    if (error.name === 'ValidationError') {
      return res.status(400).json({
        message: error.message,
      });
    }

    res.status(500).json({
      message: 'Failed to update profile',
    });
  }
};

// GET /api/users/:id
const getUserById = async (req, res) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).json({ message: 'Invalid user ID' });
    }

    const user = await User.findById(req.params.id).select('-email');

    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }

    res.json(user);
  } catch (error) {
    res.status(500).json({
      message: 'Failed to fetch user',
    });
  }
};

module.exports = {
  getMyProfile,
  updateMyProfile,
  getUserById,
};

const mongoose = require('mongoose');
const User = require('../models/User');

// GET /api/users/me
const getMyProfile = async (req, res) => {
  res.json(req.user);
};

// PUT /api/users/me
const updateMyProfile = async (req, res) => {
  try {
    const commonFields = ['name', 'department', 'bio'];

    const roleFields = {
      student: ['studentId', 'year', 'semester'],
      teacher: ['teacherId', 'designation'],
      admin: [],
    };

    const allowedFields = [
      ...commonFields,
      ...(roleFields[req.user.role] || []),
    ];

    const updates = {};

    allowedFields.forEach((field) => {
      if (req.body[field] !== undefined) {
        updates[field] = req.body[field];
      }
    });

    if (Object.keys(updates).length === 0) {
      return res.status(400).json({
        message: 'No valid profile fields provided',
      });
    }

    const user = await User.findById(req.user._id);

    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }

    Object.assign(user, updates);
    await user.save();

    res.json(user);
  } catch (error) {
    if (error.name === 'ValidationError') {
      return res.status(400).json({
        message: error.message,
      });
    }

    res.status(500).json({
      message: 'Failed to update profile',
    });
  }
};

// GET /api/users/:id
const getUserById = async (req, res) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).json({ message: 'Invalid user ID' });
    }

    const user = await User.findById(req.params.id).select('-email');

    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }

    res.json(user);
  } catch (error) {
    res.status(500).json({
      message: 'Failed to fetch user',
    });
  }
};

module.exports = {
  getMyProfile,
  updateMyProfile,
  getUserById,
};
