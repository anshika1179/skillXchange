const express = require('express');
const { createSession, listMine, getOne, cancelSession } = require('../controllers/sessionController');
const { getSessionPayment } = require('../controllers/paymentController');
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
router.get('/:id', getOne);

module.exports = router;
