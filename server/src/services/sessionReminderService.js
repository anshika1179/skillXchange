const Session = require('../models/Session');
const Notification = require('../models/Notification');

const REMINDER_WINDOW_MS = 15 * 60 * 1000; // 15 minutes before start

async function notifyStartingSoonForUser(userId, now = Date.now()) {
  const windowStart = new Date(now - 5 * 60 * 1000);
  const windowEnd = new Date(now + REMINDER_WINDOW_MS);

  const sessions = await Session.find({
    $or: [{ teacher: userId }, { learner: userId }],
    status: 'confirmed',
    scheduledAt: { $gte: windowStart, $lte: windowEnd },
  })
    .populate('skill', 'name')
    .lean();

  for (const session of sessions) {
    const link = `/sessions/${session._id}`;
    const existing = await Notification.exists({
      user: userId,
      type: 'session_starting_soon',
      link,
    });
    if (existing) continue;

    const skillName = session.skill?.name || 'your booked session';
    const msUntil = new Date(session.scheduledAt).getTime() - now;
    const message =
      msUntil <= 0
        ? `Your session "${skillName}" is live now. Join the video call!`
        : `Your session "${skillName}" starts in ${Math.max(1, Math.ceil(msUntil / 60000))} min. Open it to join the call.`;

    await Notification.create({
      user: userId,
      type: 'session_starting_soon',
      message,
      link,
    });
  }
}

module.exports = { notifyStartingSoonForUser, REMINDER_WINDOW_MS };
