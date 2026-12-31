const express = require('express');
const { rateLimit } = require('express-rate-limit');
const { protect } = require('../middleware/auth');
const { getTrialVideoStatus, joinTrialVideo } = require('../controllers/trialVideoController');

const router = express.Router();

const trialJoinLimiter = rateLimit({
  windowMs: 60 * 1000,
  max: 20,
  standardHeaders: true,
  legacyHeaders: false,
});

router.use(protect);
router.get('/status', getTrialVideoStatus);
router.post('/join', trialJoinLimiter, joinTrialVideo);

module.exports = router;
