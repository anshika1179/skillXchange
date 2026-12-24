function formatISTDate(date) {
  const parts = new Intl.DateTimeFormat('en-IN', {
    timeZone: 'Asia/Kolkata',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(date);

  const year = parts.find(p => p.type === 'year').value;
  const month = parts.find(p => p.type === 'month').value;
  const day = parts.find(p => p.type === 'day').value;

  return `${year}-${month}-${day}`;
}

export function getTodayISTDate() {
  return formatISTDate(new Date());
}

function getNext14Days() {
  const today = getTodayISTDate();
  const [year, month, day] = today.split('-').map(Number);

  return Array.from({ length: 14 }, (_, i) => {
    const date = new Date(Date.UTC(year, month - 1, day + i, 12));
    return formatISTDate(date);
  });
}

function formatSlotTime(iso) {
  return new Date(iso).toLocaleTimeString('en-IN', {
    timeZone: 'Asia/Kolkata',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export default function SlotPicker({ selectedDate, onDateChange, slots = [], selectedSlot, onSelectSlot }) {
  const days = getNext14Days();

  return (
    <div className="space-y-4">
      <div>
        <p className="mb-2 text-sm font-semibold text-charcoal">Select a date</p>
        <div className="flex gap-2 overflow-x-auto pb-2">
          {days.map((day) => {
            const active = day === selectedDate;
            return (
              <button
                key={day}
                type="button"
                onClick={() => onDateChange(day)}
                className={`shrink-0 rounded-control border px-3 py-2 text-xs font-semibold ${
                  active
                    ? 'border-accent bg-accent text-offwhite'
                    : 'border-charcoal/20 bg-offwhite text-charcoal hover:border-charcoal/40'
                }`}
              >
                {day}
              </button>
            );
          })}
        </div>
      </div>

      <div>
        <p className="mb-2 text-sm font-semibold text-charcoal">Available 60-minute slots</p>
        {slots.length === 0 ? (
          <p className="text-sm text-charcoal/60">No slots loaded for this date.</p>
        ) : (
          <div className="grid grid-cols-3 gap-2 sm:grid-cols-4">
            {slots.map((slot) => {
              const isSelected = selectedSlot?.startAt === slot.startAt;
              return (
                <button
                  key={slot.startAt}
                  type="button"
                  disabled={!slot.available}
                  onClick={() => onSelectSlot(slot)}
                  className={`rounded-control border px-3 py-2 text-xs font-semibold ${
                    !slot.available
                      ? 'cursor-not-allowed border-charcoal/10 bg-charcoal/5 text-charcoal/35'
                      : isSelected
                      ? 'border-accent bg-accent text-offwhite'
                      : 'border-charcoal/20 bg-offwhite text-charcoal hover:border-charcoal/45'
                  }`}
                >
                  {formatSlotTime(slot.startAt)}
                </button>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
