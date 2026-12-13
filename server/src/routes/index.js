const express = require('express');
const env = require('../config/env');

const router = express.Router();

router.get('/health', (req, res) => {
  res.status(200).json({
    status: 'ok',
    env: env.nodeEnv,
    uptime: Math.floor(process.uptime()),
  });
});

module.exports = router;
