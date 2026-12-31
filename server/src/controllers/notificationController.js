const mongoose = require('mongoose');
const Notification = require('../models/Notification');
const { notifyStartingSoonForUser } = require('../services/sessionReminderService');
const ApiError = require('../utils/apiError');
const asyncHandler = require('../utils/asyncHandler');

const listNotifications = asyncHandler(async (req, res) => {
  try {
    await notifyStartingSoonForUser(req.user._id);
  } catch (err) {
    console.error('Failed to generate starting-soon notifications:', err.message);
  }

  const [notifications, unreadCount] = await Promise.all([
    Notification.find({ user: req.user._id })
      .sort({ createdAt: -1 })
      .limit(20)
      .lean(),
    Notification.countDocuments({ user: req.user._id, read: false }),
  ]);

  res.status(200).json({ notifications, unreadCount });
});

const markAsRead = asyncHandler(async (req, res) => {
  const { id } = req.params;
  if (!mongoose.Types.ObjectId.isValid(id)) {
    throw new ApiError(404, 'NOT_FOUND', 'Notification not found');
  }

  const notification = await Notification.findById(id);
  if (!notification) {
    throw new ApiError(404, 'NOT_FOUND', 'Notification not found');
  }

  if (notification.user.toString() !== req.user._id.toString()) {
    throw new ApiError(403, 'FORBIDDEN', 'You cannot modify this notification');
  }

  if (!notification.read) {
    notification.read = true;
    await notification.save();
  }

  res.status(200).json({ notification });
});

module.exports = { listNotifications, markAsRead };
