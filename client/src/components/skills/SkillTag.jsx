export default function SkillTag({ tag, onRemove }) {
  return (
    <span className="inline-flex items-center gap-1.5 rounded-full border border-charcoal/20 bg-offwhite px-3 py-1 text-xs font-semibold text-charcoal">
      <span>{tag}</span>
      {onRemove && (
        <button
          type="button"
          onClick={() => onRemove(tag)}
          aria-label={`Remove ${tag}`}
          className="text-charcoal/60 hover:text-charcoal"
        >
          ×
        </button>
      )}
    </span>
  );
}
