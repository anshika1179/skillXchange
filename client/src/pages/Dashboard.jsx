import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import PageShell from '../components/layout/PageShell';
import MyPassCard from '../components/payments/MyPassCard';
import SessionCard from '../components/sessions/SessionCard';
import useAuth from '../hooks/useAuth';
import api from '../api/axios';
import { formatINR } from '../utils/money';

export default function Dashboard() {
  const { user } = useAuth();
  const [earnings, setEarnings] = useState(null);
  const [upcomingSessions, setUpcomingSessions] = useState([]);

  useEffect(() => {
    let active = true;
    api
      .get('/users/me/earnings')
      .then((res) => {
        if (active) setEarnings(res.data);
      })
      .catch(() => {});
    api
      .get('/sessions', { params: { role: 'all' } })
      .then((res) => {
        if (!active) return;
        const now = Date.now();
        const upcoming = (res.data.items || [])
          .filter(
            (s) => s.status === 'confirmed' && new Date(s.scheduledAt).getTime() > now
          )
          .sort((a, b) => new Date(a.scheduledAt) - new Date(b.scheduledAt))
          .slice(0, 3);
        setUpcomingSessions(upcoming);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  return (
    <PageShell>
      <div className="space-y-6">
        <div className="rounded-card bg-charcoal px-6 py-6 text-offwhite">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h1 className="text-2xl font-semibold">Welcome, {user?.name}</h1>
              <p className="mt-1 text-sm text-offwhite/80">
                Manage your skills, discover peers, and track your sessions.
              </p>
            </div>
            {user?.role === 'admin' && (
              <Link
                to="/admin"
                className="rounded-control bg-accent px-4 py-2 text-xs font-semibold text-offwhite hover:opacity-90"
              >
                Admin Panel
              </Link>
            )}
          </div>
        </div>

        {user?.role === 'student' && <MyPassCard />}

        {earnings && (
          <div className="rounded-card border border-charcoal/15 bg-offwhite p-5">
            <h2 className="text-base font-semibold text-charcoal">Teacher earnings</h2>
            <div className="mt-2 flex flex-wrap gap-6 text-sm text-charcoal/80">
              <span>Sessions taught: {earnings.sessionsTaught}</span>
              <span>Total payout: {formatINR(earnings.payoutTotal)}</span>
            </div>
          </div>
        )}

        <div className="rounded-card border border-charcoal/15 bg-offwhite p-5 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-base font-semibold text-charcoal">Upcoming Sessions</h2>
            <Link
              to="/sessions"
              className="text-xs font-semibold text-charcoal underline"
            >
              View All Sessions
            </Link>
          </div>
          {upcomingSessions.length === 0 ? (
            <p className="text-sm text-charcoal/70">No upcoming confirmed sessions.</p>
          ) : (
            <div className="space-y-3">
              {upcomingSessions.map((session) => (
                <SessionCard
                  key={session._id}
                  session={session}
                  role="all"
                  currentUserId={user?.id}
                />
              ))}
            </div>
          )}
        </div>

        <div className="grid gap-4 sm:grid-cols-3">
          <Link
            to="/profile"
            className="rounded-card border border-charcoal/15 bg-offwhite p-5 hover:border-charcoal/35"
          >
            <h2 className="text-base font-semibold text-charcoal">Your Profile</h2>
            <p className="mt-1 text-sm text-charcoal/70">
              Add skills you teach and tags you want to learn.
            </p>
          </Link>

          <Link
            to="/search"
            className="rounded-card border border-charcoal/15 bg-offwhite p-5 hover:border-charcoal/35"
          >
            <h2 className="text-base font-semibold text-charcoal">Find a Mentor</h2>
            <p className="mt-1 text-sm text-charcoal/70">
              Search peer skills and book a 1-on-1 session.
            </p>
          </Link>

          <Link
            to="/trial-call"
            className="rounded-card border border-charcoal/15 bg-offwhite p-5 hover:border-charcoal/35"
          >
            <h2 className="text-base font-semibold text-charcoal">Video Call Room</h2>
            <p className="mt-1 text-sm text-charcoal/70">
              Join your paid session with HD video, audio, and screen sharing.
            </p>
          </Link>
        </div>
      </div>
    </PageShell>
  );
}
