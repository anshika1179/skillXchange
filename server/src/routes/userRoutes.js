const express = require('express');
const { getMe, updateMe } = require('../controllers/userController');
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

module.exports = router;
