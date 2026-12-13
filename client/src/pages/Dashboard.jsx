import { Link } from 'react-router-dom';
import PageShell from '../components/layout/PageShell';
import useAuth from '../hooks/useAuth';

export default function Dashboard() {
  const { user } = useAuth();

  return (
    <PageShell>
      <div className="space-y-6">
        <div className="rounded-card bg-charcoal px-6 py-6 text-offwhite">
          <h1 className="text-2xl font-semibold">Welcome, {user?.name}</h1>
          <p className="mt-1 text-sm text-offwhite/80">
            Manage your skills, discover peers, and track your sessions.
          </p>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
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
        </div>
      </div>
    </PageShell>
  );
}
