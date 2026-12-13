function zonedDateTimeToUtc(dateStr, hour, timeZone = 'Asia/Kolkata') {
  const [year, month, day] = dateStr.split('-').map(Number);
  const utcGuess = new Date(Date.UTC(year, month - 1, day, hour, 0, 0));

  const formatter = new Intl.DateTimeFormat('en-US', {
    timeZone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: false,
  });

  const parts = {};
  for (const part of formatter.formatToParts(utcGuess)) {
    if (part.type !== 'literal') {
      parts[part.type] = Number(part.value);
    }
  }

  const tzHour = parts.hour === 24 ? 0 : parts.hour;
  const asUtc = Date.UTC(parts.year, parts.month - 1, parts.day, tzHour, parts.minute, parts.second);
  const offsetMs = asUtc - utcGuess.getTime();

  return new Date(utcGuess.getTime() - offsetMs);
}

module.exports = { zonedDateTimeToUtc };
