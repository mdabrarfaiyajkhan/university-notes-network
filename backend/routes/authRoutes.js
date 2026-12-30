
const express = require('express');
const { rateLimit } = require('express-rate-limit');

const router = express.Router();

const {
  registerUser,
  loginUser,
} = require('../controllers/authController');

// Login: maximum 10 attempts per 15 minutes
const loginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 10,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  message: {
    success: false,
    message: 'Too many login attempts. Please try again later.',
  },
});

// Registration: maximum 5 attempts per hour
const registerLimiter = rateLimit({
  windowMs: 60 * 60 * 1000,
  limit: 5,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  message: {
    success: false,
    message: 'Too many registration attempts. Please try again later.',
  },
});

router.post('/register', registerLimiter, registerUser);
router.post('/login', loginLimiter, loginUser);

module.exports = router;
