const { zonedDateTimeToUtc } = require('./time');

const DEFAULT_START_TIME = '09:00';
const DEFAULT_END_TIME = '21:00';
const TIME_REGEX = /^([01]\d|2[0-3]):([0-5]\d)$/;

const WEEKDAY_MAP = {
  Sun: 0,
  Mon: 1,
  Tue: 2,
  Wed: 3,
  Thu: 4,
  Fri: 5,
  Sat: 6,
};

function getDefaultPeriods() {
  return [{ startTime: DEFAULT_START_TIME, endTime: DEFAULT_END_TIME }];
}

function getDefaultAvailability() {
  return Array.from({ length: 7 }, (_, dayOfWeek) => ({
    dayOfWeek,
    enabled: true,
    startTime: DEFAULT_START_TIME,
    endTime: DEFAULT_END_TIME,
    periods: getDefaultPeriods(),
  }));
}

function parseTimeToMinutes(timeStr) {
  if (typeof timeStr !== 'string' || !TIME_REGEX.test(timeStr)) {
    return null;
  }
  const [hours, minutes] = timeStr.split(':').map(Number);
  return hours * 60 + minutes;
}

function extractRawPeriods(entry) {
  if (Array.isArray(entry.periods)) {
    return entry.periods;
  }
  if (Array.isArray(entry.ranges)) {
    return entry.ranges;
  }
  if (entry.startTime !== undefined || entry.endTime !== undefined) {
    return [
      {
        startTime: entry.startTime ?? DEFAULT_START_TIME,
        endTime: entry.endTime ?? DEFAULT_END_TIME,
      },
    ];
  }
  return entry.enabled ? getDefaultPeriods() : [];
}

function validateAndNormalizeAvailability(availability) {
  if (!Array.isArray(availability) || availability.length !== 7) {
    return { error: 'Availability must be an array of 7 weekday entries (0-6)' };
  }

  const seenDays = new Set();
  const normalized = [];

  for (const entry of availability) {
    if (!entry || typeof entry !== 'object') {
      return { error: 'Each availability entry must be an object' };
    }

    const dayOfWeek = Number(entry.dayOfWeek);
    if (!Number.isInteger(dayOfWeek) || dayOfWeek < 0 || dayOfWeek > 6) {
      return { error: 'dayOfWeek must be an integer between 0 and 6' };
    }

    if (seenDays.has(dayOfWeek)) {
      return { error: `Duplicate dayOfWeek: ${dayOfWeek}` };
    }
    seenDays.add(dayOfWeek);

    if (typeof entry.enabled !== 'boolean') {
      return { error: 'enabled must be a boolean' };
    }

    const rawPeriods = extractRawPeriods(entry);
    if (entry.enabled && rawPeriods.length === 0) {
      return { error: `At least one time period is required for enabled day ${dayOfWeek}` };
    }

    const parsedPeriods = [];
    for (const p of rawPeriods) {
      if (!p || typeof p !== 'object') {
        return { error: 'Each time period must be an object' };
      }
      const startMinutes = parseTimeToMinutes(p.startTime);
      const endMinutes = parseTimeToMinutes(p.endTime);

      if (startMinutes === null || endMinutes === null) {
        return { error: 'startTime and endTime must be in HH:MM (24-hour) format' };
      }
      if (startMinutes >= endMinutes) {
        return { error: `startTime must be before endTime for day ${dayOfWeek}` };
      }

      parsedPeriods.push({
        startTime: p.startTime,
        endTime: p.endTime,
        startMinutes,
        endMinutes,
      });
    }

    parsedPeriods.sort((a, b) => a.startMinutes - b.startMinutes || a.endMinutes - b.endMinutes);

    for (let i = 1; i < parsedPeriods.length; i += 1) {
      if (parsedPeriods[i].startMinutes < parsedPeriods[i - 1].endMinutes) {
        return { error: `Overlapping time periods are not allowed for day ${dayOfWeek}` };
      }
    }

    const periods = parsedPeriods.map(({ startTime, endTime }) => ({
      startTime,
      endTime,
    }));

    normalized.push({
      dayOfWeek,
      enabled: entry.enabled,
      startTime: periods[0]?.startTime || DEFAULT_START_TIME,
      endTime: periods[periods.length - 1]?.endTime || DEFAULT_END_TIME,
      periods,
      ranges: periods,
    });
  }

  normalized.sort((a, b) => a.dayOfWeek - b.dayOfWeek);
  return { value: normalized };
}

function normalizeStoredDay(entry, dayOfWeek) {
  if (!entry) {
    return {
      dayOfWeek,
      enabled: true,
      startTime: DEFAULT_START_TIME,
      endTime: DEFAULT_END_TIME,
      periods: getDefaultPeriods(),
    };
  }

  const periods =
    Array.isArray(entry.periods) && entry.periods.length > 0
      ? entry.periods.map((p) => ({ startTime: p.startTime, endTime: p.endTime }))
      : Array.isArray(entry.ranges) && entry.ranges.length > 0
        ? entry.ranges.map((p) => ({ startTime: p.startTime, endTime: p.endTime }))
        : entry.enabled
          ? [
              {
                startTime: entry.startTime || DEFAULT_START_TIME,
                endTime: entry.endTime || DEFAULT_END_TIME,
              },
            ]
          : [];

  return {
    dayOfWeek,
    enabled: Boolean(entry.enabled),
    startTime: periods[0]?.startTime || entry.startTime || DEFAULT_START_TIME,
    endTime: periods[periods.length - 1]?.endTime || entry.endTime || DEFAULT_END_TIME,
    periods,
    ranges: periods,
  };
}

function getEffectiveAvailability(availability) {
  if (!Array.isArray(availability) || availability.length === 0) {
    return getDefaultAvailability();
  }

  const byDay = new Map();
  for (const entry of availability) {
    if (entry && Number.isInteger(entry.dayOfWeek) && entry.dayOfWeek >= 0 && entry.dayOfWeek <= 6) {
      byDay.set(entry.dayOfWeek, entry);
    }
  }

  return Array.from({ length: 7 }, (_, dayOfWeek) =>
    normalizeStoredDay(byDay.get(dayOfWeek), dayOfWeek)
  );
}

function getZonedDateInfo(date, timeZone = 'Asia/Kolkata') {
  const formatter = new Intl.DateTimeFormat('en-US', {
    timeZone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    weekday: 'short',
  });

  const parts = {};
  for (const part of formatter.formatToParts(date)) {
    if (part.type !== 'literal') {
      parts[part.type] = part.value;
    }
  }

  return {
    dateStr: `${parts.year}-${parts.month}-${parts.day}`,
    dayOfWeek: WEEKDAY_MAP[parts.weekday],
  };
}

function getDayOfWeekForDateStr(dateStr, timeZone = 'Asia/Kolkata') {
  const noonUtc = zonedDateTimeToUtc(dateStr, 12, timeZone);
  return getZonedDateInfo(noonUtc, timeZone).dayOfWeek;
}

function getDayAvailability(availability, dayOfWeek) {
  const effective = getEffectiveAvailability(availability);
  return effective.find((entry) => entry.dayOfWeek === dayOfWeek);
}

function isWithinAvailability(availability, startDate, endDate, timeZone = 'Asia/Kolkata') {
  const { dateStr, dayOfWeek } = getZonedDateInfo(startDate, timeZone);
  const dayConfig = getDayAvailability(availability, dayOfWeek);

  if (!dayConfig || !dayConfig.enabled || !Array.isArray(dayConfig.periods)) {
    return false;
  }

  return dayConfig.periods.some((period) => {
    const [startHour, startMinute] = period.startTime.split(':').map(Number);
    const [endHour, endMinute] = period.endTime.split(':').map(Number);

    const windowStart = zonedDateTimeToUtc(dateStr, startHour, timeZone, startMinute);
    const windowEnd = zonedDateTimeToUtc(dateStr, endHour, timeZone, endMinute);

    return startDate.getTime() >= windowStart.getTime() && endDate.getTime() <= windowEnd.getTime();
  });
}

function formatDateStrInTz(date, timeZone = 'Asia/Kolkata') {
  return getZonedDateInfo(new Date(date), timeZone).dateStr;
}

function addDaysToDateStr(dateStr, days, timeZone = 'Asia/Kolkata') {
  const [year, month, day] = dateStr.split('-').map(Number);
  const shifted = new Date(Date.UTC(year, month - 1, day + days, 12, 0, 0));
  return formatDateStrInTz(shifted, timeZone);
}

module.exports = {
  DEFAULT_START_TIME,
  DEFAULT_END_TIME,
  getDefaultAvailability,
  parseTimeToMinutes,
  validateAndNormalizeAvailability,
  getEffectiveAvailability,
  getDayOfWeekForDateStr,
  getDayAvailability,
  isWithinAvailability,
  formatDateStrInTz,
  addDaysToDateStr,
};
