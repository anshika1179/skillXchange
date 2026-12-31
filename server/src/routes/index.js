const express = require('express');
const env = require('../config/env');
const authRoutes = require('./authRoutes');
const userRoutes = require('./userRoutes');
const skillRoutes = require('./skillRoutes');
const sessionRoutes = require('./sessionRoutes');
const paymentRoutes = require('./paymentRoutes');
const subscriptionRoutes = require('./subscriptionRoutes');
const adminRoutes = require('./adminRoutes');
const publicRoutes = require('./publicRoutes');
const notificationRoutes = require('./notificationRoutes');
const trialVideoRoutes = require('./trialVideoRoutes');

const router = express.Router();

router.get('/health', (req, res) => {
  res.status(200).json({
    status: 'ok',
    env: env.nodeEnv,
    uptime: Math.floor(process.uptime()),
  });
});

router.use('/auth', authRoutes);
router.use('/users', userRoutes);
router.use('/skills', skillRoutes);
router.use('/sessions', sessionRoutes);
router.use('/payments', paymentRoutes);
router.use('/subscriptions', subscriptionRoutes);
router.use('/admin', adminRoutes);
router.use('/public', publicRoutes);
router.use('/notifications', notificationRoutes);
router.use('/trial-video', trialVideoRoutes);

module.exports = router;
