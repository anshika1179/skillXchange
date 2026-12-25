const express = require('express');
const { getMe, updateMe, getPublicTeacher } = require('../controllers/userController');
const { listForTeacher } = require('../controllers/ratingController');
const { listMine: listMyDiscounts } = require('../controllers/discountController');
const { earningsSummary } = require('../controllers/paymentController');
const { getMySubscription } = require('../controllers/subscriptionController');
const { protect } = require('../middleware/auth');
const validate = require('../middleware/validate');

const router = express.Router();

const updateMeSchema = {
  name: { required: false, type: 'string', min: 2, max: 80 },
  bio: { required: false, type: 'string', max: 300 },
};

router.use(protect);

router.get('/me', getMe);
router.patch('/me', validate(updateMeSchema), updateMe);
router.get('/me/discounts', listMyDiscounts);
router.get('/me/earnings', earningsSummary);
router.get('/me/subscription', getMySubscription);
router.get('/:id/public', getPublicTeacher);
router.get('/:id/ratings', listForTeacher);

module.exports = router;
