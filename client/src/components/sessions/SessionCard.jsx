import { Link } from 'react-router-dom';
import Badge from '../common/Badge';
import { formatDateTime } from '../../utils/format';
import { formatINR } from '../../utils/money';

function statusBadge(status) {
  if (status === 'confirmed') return <Badge variant="accent">confirmed</Badge>;
  if (status === 'completed') return <Badge variant="charcoal">completed</Badge>;
  return <Badge variant="muted">{status}</Badge>;
}

export default function SessionCard({ session, role }) {
  const otherPerson = role === 'teacher' ? session.learner : session.teacher;

  return (
    <div className="flex flex-wrap items-center justify-between gap-4 rounded-card border border-charcoal/15 bg-offwhite p-4">
      <div className="space-y-1">
        <p className="text-sm font-semibold text-charcoal">
          {session.skill?.name || 'Skill session'} · {otherPerson?.name || 'Student'}
        </p>
        <p className="text-xs text-charcoal/70">{formatDateTime(session.scheduledAt)}</p>
        {session.refundAmount > 0 && (
          <p className="text-xs font-semibold text-charcoal">
            Refunded {formatINR(session.refundAmount)}
          </p>
        )}
      </div>

      <div className="flex items-center gap-3">
        {statusBadge(session.status)}
        <Link
          to={`/sessions/${session._id}`}
          className="text-xs font-semibold text-charcoal underline"
        >
          Details
        </Link>
      </div>
    </div>
  );
}
