import Button from './Button';

export default function EmptyState({ icon, message, actionLabel, onAction }) {
  return (
    <div className="rounded-card border border-charcoal/15 bg-offwhite p-8 text-center">
      {icon && <div className="mb-2 text-2xl text-charcoal/60">{icon}</div>}
      <p className="text-sm text-charcoal/70">{message}</p>
      {actionLabel && onAction && (
        <div className="mt-4">
          <Button onClick={onAction}>{actionLabel}</Button>
        </div>
      )}
    </div>
  );
}
