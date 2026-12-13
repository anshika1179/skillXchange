const express = require('express');
const { createOrder, verify } = require('../controllers/paymentController');
const { protect } = require('../middleware/auth');
const validate = require('../middleware/validate');

const router = express.Router();

const orderSchema = {
  sessionId: { required: true, type: 'string' },
};

const verifySchema = {
  orderId: { required: true, type: 'string' },
  paymentId: { required: true, type: 'string' },
  signature: { required: true, type: 'string' },
};

router.use(protect);

router.post('/order', validate(orderSchema), createOrder);
router.post('/verify', validate(verifySchema), verify);

module.exports = router;
