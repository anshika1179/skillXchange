const AuditLog = require('../models/AuditLog');

const TRACKED_FIELDS = [
  'commissionRate',
  'newTeacherBoostPercent',
  'discountValidDays',
  'discountByScore',
  'platformFeePercent',
];

async function recordChanges({ actor, before, after, ip = '' }) {
  const changes = [];

  for (const field of TRACKED_FIELDS) {
    const prev = before[field];
    const next = after[field];
    if (JSON.stringify(prev) !== JSON.stringify(next)) {
      changes.push({ field, from: prev, to: next });
    }
  }

  if (changes.length === 0) {
    return null;
  }

  const row = await AuditLog.create({
    actor: actor._id,
    actorName: actor.name,
    action: 'settings.update',
    entity: 'Settings',
    changes,
    ip,
  });

  return row._id;
}

module.exports = { recordChanges };
