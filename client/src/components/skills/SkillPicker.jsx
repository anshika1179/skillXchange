export default function SkillPicker({ skills = [], selectedId, onSelect }) {
  if (skills.length <= 1) return null;

  return (
    <div className="space-y-2">
      <p className="text-sm font-semibold text-charcoal">Choose a skill</p>
      <div className="flex flex-wrap gap-2">
        {skills.map((item) => {
          const active = item.skill._id === selectedId;
          return (
            <button
              key={item.skill._id}
              type="button"
              onClick={() => onSelect(item)}
              className={`rounded-control border px-3 py-1.5 text-sm font-semibold ${
                active
                  ? 'border-accent bg-accent text-offwhite'
                  : 'border-charcoal/20 bg-offwhite text-charcoal hover:border-charcoal/40'
              }`}
            >
              {item.skill.name}
            </button>
          );
        })}
      </div>
    </div>
  );
}
