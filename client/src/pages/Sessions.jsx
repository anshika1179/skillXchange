import { useEffect, useState } from 'react';
import PageShell from '../components/layout/PageShell';
import Spinner from '../components/common/Spinner';
import EmptyState from '../components/common/EmptyState';
import SessionCard from '../components/sessions/SessionCard';
import api from '../api/axios';

export default function Sessions() {
  const [role, setRole] = useState('learner');
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    setLoading(true);
    api
      .get('/sessions', { params: { role } })
      .then((res) => {
        if (active) setItems(res.data.items || []);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [role]);

  return (
    <PageShell>
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <h1 className="text-2xl font-semibold text-charcoal">Your Sessions</h1>

          <div className="flex gap-2">
            {['learner', 'teacher'].map((tab) => (
              <button
                key={tab}
                type="button"
                onClick={() => setRole(tab)}
                className={`rounded-control px-4 py-2 text-sm font-semibold ${
                  role === tab
                    ? 'bg-charcoal text-offwhite'
                    : 'border border-charcoal/20 bg-offwhite text-charcoal'
                }`}
              >
                {tab === 'learner' ? 'As learner' : 'As teacher'}
              </button>
            ))}
          </div>
        </div>

        {loading ? (
          <div className="flex justify-center py-8">
            <Spinner />
          </div>
        ) : items.length === 0 ? (
          <EmptyState message={`No sessions as ${role} yet.`} />
        ) : (
          <div className="space-y-3">
            {items.map((session) => (
              <SessionCard key={session._id} session={session} role={role} />
            ))}
          </div>
        )}
      </div>
    </PageShell>
  );
}
