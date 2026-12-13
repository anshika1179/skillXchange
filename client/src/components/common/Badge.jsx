export default function Badge({ children, variant = 'charcoal' }) {
  const variants = {
    accent: 'bg-accent text-offwhite',
    muted: 'bg-charcoal/15 text-charcoal/70',
    charcoal: 'bg-charcoal text-offwhite',
  };

  return (
    <span
      className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold ${variants[variant] || variants.charcoal}`}
    >
      {children}
    </span>
  );
}
