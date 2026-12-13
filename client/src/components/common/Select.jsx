export default function Select({ label, id, error, options = [], className = '', ...props }) {
  return (
    <div className="space-y-1">
      {label && (
        <label htmlFor={id} className="block text-sm font-semibold text-charcoal">
          {label}
        </label>
      )}
      <select
        id={id}
        className={`w-full rounded-control border border-charcoal/25 bg-offwhite px-3 py-2 text-sm text-charcoal focus:border-accent focus:outline-none focus:ring-2 focus:ring-accent/30 ${className}`}
        {...props}
      >
        {options.map((opt) => (
          <option key={opt.value} value={opt.value}>
            {opt.label}
          </option>
        ))}
      </select>
      {error && <p className="text-xs font-semibold text-charcoal">{error}</p>}
    </div>
  );
}
