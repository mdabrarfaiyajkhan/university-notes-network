
const jwt = require('jsonwebtoken');
const User = require('../models/User');

const generateToken = (id) => {
  if (!process.env.JWT_SECRET) {
    throw new Error('JWT_SECRET is not configured');
  }

  return jwt.sign(
    { id },
    process.env.JWT_SECRET,
    { expiresIn: '7d' }
  );
};

// POST /api/auth/register
const registerUser = async (req, res) => {
  try {
    const {
      name,
      email,
      password,
      role,
      department,
      studentId,
      year,
      semester,
      teacherId,
      designation,
      bio,
    } = req.body;

    // Required field validation
    if (!name || !email || !password || !role || !department) {
      return res.status(400).json({
        message: 'Please fill in all required fields',
      });
    }

    // Validate role: Admin cannot register publicly
    if (!['student', 'teacher'].includes(role)) {
      return res.status(400).json({
        message: 'Invalid registration role',
      });
    }

    const cleanName = String(name).trim();
    const cleanEmail = String(email).trim().toLowerCase();
    const cleanDepartment = String(department).trim();

    if (cleanName.length < 2 || cleanName.length > 80) {
      return res.status(400).json({
        message: 'Name must be between 2 and 80 characters',
      });
    }

    if (!/^\S+@\S+\.\S+$/.test(cleanEmail)) {
      return res.status(400).json({
        message: 'Please provide a valid email address',
      });
    }

    if (typeof password !== 'string' || password.length < 8) {
      return res.status(400).json({
        message: 'Password must contain at least 8 characters',
      });
    }

    if (password.length > 128) {
      return res.status(400).json({
        message: 'Password is too long',
      });
    }

    if (!cleanDepartment || cleanDepartment.length > 100) {
      return res.status(400).json({
        message: 'Please provide a valid department',
      });
    }

    // Validate student academic information when supplied
    if (role === 'student') {
      if (
        (year !== undefined && (!Number.isInteger(Number(year)) || Number(year) < 1 || Number(year) > 4)) ||
        (semester !== undefined && (!Number.isInteger(Number(semester)) || Number(semester) < 1 || Number(semester) > 8))
      ) {
        return res.status(400).json({
          message: 'Invalid year or semester',
        });
      }
    }

    // Check existing account
    const userExists = await User.findOne({ email: cleanEmail });

    if (userExists) {
      return res.status(409).json({
        message: 'An account with this email already exists',
      });
    }

    const initials = cleanName
      .split(/\s+/)
      .map((part) => part[0])
      .join('')
      .slice(0, 2)
      .toUpperCase();

    const userData = {
      name: cleanName,
      email: cleanEmail,
      password,
      role,
      department: cleanDepartment,
      bio: typeof bio === 'string' ? bio.trim().slice(0, 500) : '',
      avatarInitials: initials,
    };

    if (role === 'student') {
      userData.studentId = studentId ? String(studentId).trim() : undefined;
      userData.year = year ? Number(year) : undefined;
      userData.semester = semester ? Number(semester) : undefined;
    }

    if (role === 'teacher') {
      userData.teacherId = teacherId ? String(teacherId).trim() : undefined;
      userData.designation = designation ? String(designation).trim() : undefined;
    }

    const user = await User.create(userData);

    res.status(201).json({
      user,
      token: generateToken(user._id),
    });

  } catch (error) {
    console.error('Registration error:', error.message);

    if (error.code === 11000) {
      return res.status(409).json({
        message: 'An account with this email already exists',
      });
    }

    if (error.name === 'ValidationError') {
      return res.status(400).json({
        message: error.message,
      });
    }

    res.status(500).json({
      message: 'Registration failed. Please try again later.',
    });
  }
};

// POST /api/auth/login
const loginUser = async (req, res) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({
        message: 'Please provide email and password',
      });
    }

    const cleanEmail = String(email).trim().toLowerCase();

    // Explicitly select password because the model hides it by default
    const user = await User.findOne({ email: cleanEmail })
      .select('+password');

    if (!user || !(await user.matchPassword(password))) {
      return res.status(401).json({
        message: 'Invalid email or password',
      });
    }

    res.status(200).json({
      user,
      token: generateToken(user._id),
    });

  } catch (error) {
    console.error('Login error:', error.message);

    res.status(500).json({
      message: 'Login failed. Please try again later.',
    });
  }
};

module.exports = {
  registerUser,
  loginUser,
};
