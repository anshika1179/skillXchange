const express = require('express');
const { register, login, me, logout } = require('../controllers/authController');
const { protect } = require('../middleware/auth');
const validate = require('../middleware/validate');

const router = express.Router();

const registerSchema = {
  name: { required: true, type: 'string', min: 2, max: 80 },
  email: { required: true, type: 'string', email: true },
  password: { required: true, type: 'string', min: 8, max: 128 },
};

const loginSchema = {
  email: { required: true, type: 'string', email: true },
  password: { required: true, type: 'string', min: 1 },
};

router.post('/register', validate(registerSchema), register);
router.post('/login', validate(loginSchema), login);
router.get('/me', protect, me);
router.post('/logout', protect, logout);

module.exports = router;
