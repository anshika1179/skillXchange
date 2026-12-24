const express = require('express');
const { createSession, listMine, getOne, cancelSession, rescheduleSession, markAttendance } = require('../controllers/sessionController');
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

module.exports = router;
