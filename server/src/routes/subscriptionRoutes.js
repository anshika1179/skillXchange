const express = require('express');
const { createOrder, verify } = require('../controllers/subscriptionController');
const { protect, restrictTo } = require('../middleware/auth');

const router = express.Router();

router.use(protect, restrictTo('student'));

router.post('/order', createOrder);
router.post('/verify', verify);

module.exports = router;
