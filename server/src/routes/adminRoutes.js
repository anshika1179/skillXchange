const express = require('express');
const {
  getSettings,
  updateSettings,
  listAudit,
  revenueSummary,
} = require('../controllers/adminController');
const { protect, restrictTo } = require('../middleware/auth');

const router = express.Router();

router.use(protect, restrictTo('admin'));

router.get('/settings', getSettings);
router.patch('/settings', updateSettings);
router.get('/audit', listAudit);
router.get('/revenue', revenueSummary);

module.exports = router;
