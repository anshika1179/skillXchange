const jwt = require('jsonwebtoken');
const env = require('../config/env');
const User = require('../models/User');
const ApiError = require('../utils/apiError');
const asyncHandler = require('../utils/asyncHandler');
const publicUser = require('../utils/publicUser');

function signToken(user) {
  return jwt.sign({ sub: user._id.toString(), role: user.role }, env.jwtSecret, {
    expiresIn: env.jwtExpiresIn,
  });
}

const register = asyncHandler(async (req, res) => {
  const { name, email, password, role } = req.body;
  const normalizedEmail = email.trim().toLowerCase();

  if (role !== undefined && role !== 'student' && role !== 'admin') {
    throw new ApiError(400, 'VALIDATION_ERROR', 'Choose a valid role');
  }

  const existing = await User.findOne({ email: normalizedEmail });
  if (existing) {
    throw new ApiError(409, 'EMAIL_EXISTS', 'Email already registered', {
      email: 'Email already registered',
    });
  }

  const user = await User.create({
    name: name.trim(),
    email: normalizedEmail,
    passwordHash: password,
    ...(role ? { role } : {}),
  });

  const token = signToken(user);
  res.status(201).json({ token, user: publicUser.self(user) });
});

const login = asyncHandler(async (req, res) => {
  const { email, password } = req.body;
  const normalizedEmail = email.trim().toLowerCase();

  const user = await User.findOne({ email: normalizedEmail }).select('+passwordHash');
  if (!user) {
    throw new ApiError(401, 'INVALID_CREDENTIALS', 'Invalid email or password');
  }

  const matches = await user.comparePassword(password);
  if (!matches) {
    throw new ApiError(401, 'INVALID_CREDENTIALS', 'Invalid email or password');
  }

  const token = signToken(user);
  res.status(200).json({ token, user: publicUser.self(user) });
});

const me = asyncHandler(async (req, res) => {
  res.status(200).json({ user: publicUser.self(req.user) });
});

const logout = asyncHandler(async (req, res) => {
  res.status(200).json({ ok: true });
});

module.exports = { register, login, me, logout };
