export default function Button({
  children,
  variant = 'primary',
  loading = false,
  disabled = false,
  className = '',
  ...props
}) {
  const base =
    'inline-flex items-center justify-center rounded-control px-4 py-2 text-sm font-semibold transition-opacity focus:outline-none focus:ring-2 focus:ring-accent/40 disabled:cursor-not-allowed disabled:opacity-50';

  const variants = {
    primary: 'bg-accent text-offwhite hover:opacity-90',
    outline: 'border border-charcoal/30 bg-transparent text-charcoal hover:bg-charcoal/5',
    ghost: 'bg-transparent text-charcoal hover:bg-charcoal/5',
  };

  return (
    <button
      disabled={disabled || loading}
      className={`${base} ${variants[variant] || variants.primary} ${className}`}
      {...props}
    >
      {loading ? 'Please wait...' : children}
    </button>
  );
}
