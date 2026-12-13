import { Link } from 'react-router-dom';
import PageShell from '../components/layout/PageShell';

export default function NotFound() {
  return (
    <PageShell>
      <div className="py-12">
        <h1 className="text-2xl font-semibold text-charcoal">Page not found</h1>
        <p className="mt-2 text-sm text-charcoal/70">
          The page you are looking for does not exist.
        </p>
        <Link
          to="/"
          className="mt-4 inline-block rounded-control bg-accent px-4 py-2 text-sm font-semibold text-offwhite hover:opacity-90"
        >
          Back home
        </Link>
      </div>
    </PageShell>
  );
}
