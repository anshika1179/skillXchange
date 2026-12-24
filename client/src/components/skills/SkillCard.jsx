import { Link } from 'react-router-dom';
import Badge from '../common/Badge';
import Button from '../common/Button';
import { formatDuration } from '../../utils/format';

export default function SkillCard({ skill, teacher, price, to, onEdit, onDeactivate }) {
  const basePaise = price?.basePrice ?? skill.basePrice ?? 0;
  const effectivePaise = price?.effectivePrice ?? basePaise;
  const isNewTeacher = Boolean(price?.isNewTeacher);
  const isBoosted = effectivePaise < basePaise;

  const baseRupees = Math.round(basePaise / 100);
  const effectiveRupees = Math.round(effectivePaise / 100);

  return (
    <div
      className={`rounded-card border border-charcoal/15 bg-offwhite p-5 ${
        to ? 'hover:border-charcoal/40' : ''
      }`}
    >
      <div className="flex items-start justify-between gap-3">
        <div>
          {to ? (
            <h3 className="text-base font-semibold text-charcoal">
              <Link to={to} className="hover:underline">
                {skill.name}
              </Link>
            </h3>
          ) : (
            <h3 className="text-base font-semibold text-charcoal">{skill.name}</h3>
          )}
          <p className="text-xs text-charcoal/60">
            {skill.category}
            {teacher?.name ? ` · ${teacher.name}` : ''}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {isNewTeacher && <Badge variant="accent">New teacher</Badge>}
          <Badge variant="charcoal">{skill.level}</Badge>
          {!teacher && (
            <Badge variant={skill.isActive ? 'accent' : 'muted'}>
              {skill.isActive ? 'Active' : 'Inactive'}
            </Badge>
          )}
        </div>
      </div>

      {skill.description && (
        <p className="mt-2 text-sm text-charcoal/80">{skill.description}</p>
      )}

      <div className="mt-4 flex items-center justify-between">
        <div className="flex items-baseline gap-2">
          <span className="text-sm font-semibold text-charcoal">₹{effectiveRupees}</span>
          {isBoosted && (
            <span className="text-xs text-charcoal/50 line-through">₹{baseRupees}</span>
          )}
          <span className="text-xs text-charcoal/70">· {formatDuration(skill.durationMinutes)}</span>
        </div>

        {(to || onEdit || onDeactivate) && (
          <div className="flex items-center gap-2">
            {to && (
              <Button variant="outline" to={to}>
                View profile
              </Button>
            )}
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
