import Badge from '../common/Badge';
import Button from '../common/Button';
import { formatDuration } from '../../utils/format';

export default function SkillCard({ skill, onEdit, onDeactivate }) {
  const rupees = Math.round((skill.basePrice || 0) / 100);

  return (
    <div className="rounded-card border border-charcoal/15 bg-offwhite p-5">
      <div className="flex items-start justify-between gap-3">
        <div>
          <h3 className="text-base font-semibold text-charcoal">{skill.name}</h3>
          <p className="text-xs text-charcoal/60">{skill.category}</p>
        </div>
        <div className="flex items-center gap-2">
          <Badge variant="charcoal">{skill.level}</Badge>
          <Badge variant={skill.isActive ? 'accent' : 'muted'}>
            {skill.isActive ? 'Active' : 'Inactive'}
          </Badge>
        </div>
      </div>

      {skill.description && (
        <p className="mt-2 text-sm text-charcoal/80">{skill.description}</p>
      )}

      <div className="mt-4 flex items-center justify-between">
        <p className="text-sm font-semibold text-charcoal">
          ₹{rupees} · {formatDuration(skill.durationMinutes)}
        </p>

        {(onEdit || onDeactivate) && (
          <div className="flex items-center gap-2">
            {onEdit && (
              <Button variant="outline" onClick={() => onEdit(skill)}>
                Edit
              </Button>
            )}
            {onDeactivate && skill.isActive && (
              <Button variant="ghost" onClick={() => onDeactivate(skill)}>
                Deactivate
              </Button>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
