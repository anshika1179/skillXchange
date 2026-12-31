const express = require('express');
const { rateLimit } = require('express-rate-limit');
const { createSession, listMine, getOne, cancelSession, rescheduleSession, markAttendance } = require('../controllers/sessionController');
const {
  joinVideo,
  getVideoStatus,
  leaveVideo,
  submitVideoKeyExchange,
  getVideoKeyExchange,
  confirmVideoKeyExchange,
  abortVideoKeyExchange,
} = require('../controllers/videoController');
const { getSessionPayment } = require('../controllers/paymentController');
const { createRating } = require('../controllers/ratingController');
const { protect } = require('../middleware/auth');
const validate = require('../middleware/validate');

const router = express.Router();

const createSessionSchema = {
  skillId: { required: true, type: 'string' },
  scheduledAt: { required: true, type: 'string' },
};

router.use(protect);

router.post('/', validate(createSessionSchema), createSession);
router.get('/', listMine);
router.get('/:id/payment', getSessionPayment);
router.post('/:id/cancel', cancelSession);
router.post('/:id/reschedule', validate({ scheduledAt: { required: true, type: 'string' } }), rescheduleSession);
router.post('/:id/attendance', markAttendance);
router.post('/:id/rating', createRating);
router.get('/:id', getOne);

const videoJoinLimiter = rateLimit({
  windowMs: 60 * 1000,
  max: 30,
  standardHeaders: true,
  legacyHeaders: false,
});

router.post('/:sessionId/video/join', videoJoinLimiter, joinVideo);
router.get('/:sessionId/video/status', getVideoStatus);
router.post('/:sessionId/video/leave', leaveVideo);
router.post('/:sessionId/video/key-exchange', videoJoinLimiter, submitVideoKeyExchange);
router.get('/:sessionId/video/key-exchange', videoJoinLimiter, getVideoKeyExchange);
router.post('/:sessionId/video/key-exchange/confirm', videoJoinLimiter, confirmVideoKeyExchange);
router.post('/:sessionId/video/key-exchange/abort', videoJoinLimiter, abortVideoKeyExchange);

module.exports = router;
