export default function StarInput({ value = 0, onChange }) {
  const handleKeyDown = (e, star) => {
    if (e.key === 'ArrowRight' || e.key === 'ArrowUp') {
      e.preventDefault();
      onChange(Math.min(5, (value || star) + 1));
    } else if (e.key === 'ArrowLeft' || e.key === 'ArrowDown') {
      e.preventDefault();
      onChange(Math.max(1, (value || star) - 1));
    }
  };

  return (
    <div role="radiogroup" aria-label="Rating score" className="flex items-center gap-1">
      {[1, 2, 3, 4, 5].map((star) => {
        const selected = star <= value;
        return (
          <button
            key={star}
            type="button"
            role="radio"
            aria-checked={value === star}
            aria-label={`${star} star${star > 1 ? 's' : ''}`}
            onClick={() => onChange(star)}
            onKeyDown={(e) => handleKeyDown(e, star)}
            className={`rounded-control px-1.5 py-1 text-xl focus:outline-none focus:ring-2 focus:ring-accent/40 ${
              selected ? 'text-accent' : 'text-charcoal/25'
            }`}
          >
            ★
          </button>
        );
      })}
    </div>
  );
}
