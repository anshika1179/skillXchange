const mongoose = require('mongoose');
const Session = require('../models/Session');
const Payment = require('../models/Payment');
const ApiError = require('../utils/apiError');
const asyncHandler = require('../utils/asyncHandler');
const {
  getLiveKitConfig,
  generateOpaqueIdentity,
  createRoom,
  generateRoomToken,
} = require('../services/livekitService');

const TRIAL_TTL_SECONDS = 300;

async function findAuthorizedPaidSession(userId, sessionId) {
  const uid = userId.toString();

  if (sessionId) {
    if (!mongoose.Types.ObjectId.isValid(sessionId)) {
      throw new ApiError(404, 'NOT_FOUND', 'Session not found');
    }

    const session = await Session.findById(sessionId).populate('skill', 'name').lean();
    if (!session) {
      throw new ApiError(404, 'NOT_FOUND', 'Session not found');
    }

    const isParticipant =
      session.teacher.toString() === uid || session.learner.toString() === uid;
    if (!isParticipant) {
      throw new ApiError(403, 'FORBIDDEN', 'You are not a participant in this session');
    }

    if (session.status !== 'confirmed') {
      throw new ApiError(
        403,
        'PAYMENT_REQUIRED',
        'Trial video call is only available after payment is successful.'
      );
    }

    const payment = await Payment.findOne({
      session: session._id,
      status: 'paid',
      signatureVerified: true,
    }).lean();

    if (!payment) {
      throw new ApiError(
        403,
        'PAYMENT_REQUIRED',
        'Trial video call is only available after a verified successful payment.'
      );
    }

    return { session, payment };
  }

  // Fallback: find the user's most recent confirmed session with a verified paid payment
  const confirmedSessions = await Session.find({
    $or: [{ teacher: userId }, { learner: userId }],
    status: 'confirmed',
  })
    .populate('skill', 'name')
    .sort({ updatedAt: -1 })
    .lean();

  if (confirmedSessions.length === 0) {
    return null;
  }

  const sessionIds = confirmedSessions.map((s) => s._id);
  const payments = await Payment.find({
    session: { $in: sessionIds },
    status: 'paid',
    signatureVerified: true,
  }).lean();

  const paidBySession = new Map(payments.map((p) => [p.session.toString(), p]));
  for (const session of confirmedSessions) {
    const payment = paidBySession.get(session._id.toString());
    if (payment) {
      return { session, payment };
    }
  }

  return null;
}

const getTrialVideoStatus = asyncHandler(async (req, res) => {
  const sessionId = req.query?.sessionId ? String(req.query.sessionId) : null;
  let result = null;
  try {
    result = await findAuthorizedPaidSession(req.user._id, sessionId);
  } catch (err) {
    if (err.statusCode === 403 && err.code === 'PAYMENT_REQUIRED') {
      return res.status(200).json({
        allowed: false,
        reason: err.message,
      });
    }
    throw err;
  }

  if (!result) {
    return res.status(200).json({
      allowed: false,
      reason: 'Complete a session payment first to unlock the trial video call.',
    });
  }

  res.status(200).json({
    allowed: true,
    sessionId: result.session._id,
    skillTitle: result.session.skill?.name || 'Booked session',
    paymentStatus: result.payment.status,
    roomCode: result.session._id.toString(),
  });
});

const joinTrialVideo = asyncHandler(async (req, res) => {
  const sessionId = req.body?.sessionId ? String(req.body.sessionId) : null;
  const result = await findAuthorizedPaidSession(req.user._id, sessionId);

  if (!result) {
    throw new ApiError(
      403,
      'PAYMENT_REQUIRED',
      'Trial video call is only available after a verified successful payment.'
    );
  }

  let url;
  try {
    ({ url } = getLiveKitConfig());
  } catch (err) {
    if (err.code === 'LIVEKIT_CONFIG_ERROR') {
      throw new ApiError(
        503,
        'LIVEKIT_CONFIG_ERROR',
        'LiveKit is not configured on the server yet. Set LIVEKIT_URL, LIVEKIT_API_KEY, and LIVEKIT_API_SECRET.'
      );
    }
    throw err;
  }
  const roomCode = result.session._id.toString();
  const roomName = `trial_${roomCode}`;

  try {
    await createRoom({ roomName, maxParticipants: 2 });
  } catch (err) {
    // Allow the other participant of this paid session to join the same trial room
    if (err.statusCode !== 502) {
      throw err;
    }
  }

  const identity = generateOpaqueIdentity();
  const token = await generateRoomToken({
    roomName,
    identity,
    ttlSeconds: TRIAL_TTL_SECONDS,
  });

  res.status(200).json({
    url,
    token,
    roomName,
    roomCode,
    sessionId: result.session._id,
    ttlSeconds: TRIAL_TTL_SECONDS,
  });
});

module.exports = {
  getTrialVideoStatus,
  joinTrialVideo,
};
