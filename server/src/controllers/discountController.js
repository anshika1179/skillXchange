const Discount = require('../models/Discount');
const asyncHandler = require('../utils/asyncHandler');

const listMine = asyncHandler(async (req, res) => {
  const now = Date.now();
  const docs = await Discount.find({ user: req.user._id }).sort({ createdAt: -1 }).lean();

  const items = docs.map((d) => ({
    ...d,
    isExpired: d.status === 'expired' || new Date(d.expiresAt).getTime() <= now,
  }));

  res.status(200).json({ items, count: items.length });
});

module.exports = { listMine };
