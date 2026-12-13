const express = require('express');
const { listForTeacher } = require('../controllers/ratingController');
const { protect } = require('../middleware/auth');

const router = express.Router();

router.get('/teachers/:id/ratings', protect, listForTeacher);

module.exports = router;
