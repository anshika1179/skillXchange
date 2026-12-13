function getNext14Days() {
  const days = [];
  const today = new Date();
  for (let i = 0; i < 14; i += 1) {
    const d = new Date(Date.UTC(today.getUTCFullYear(), today.getUTCMonth(), today.getUTCDate() + i));
    days.push(d.toISOString().slice(0, 10));
  }
  return days;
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
