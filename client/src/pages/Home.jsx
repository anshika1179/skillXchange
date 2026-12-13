import { Link } from 'react-router-dom';
import PageShell from '../components/layout/PageShell';

export default function Home() {
  return (
    <PageShell>
      <section className="rounded-card bg-charcoal px-8 py-12 text-offwhite">
        <h1 className="text-3xl font-semibold tracking-tight">
          Learn from peers. Teach what you know.
        </h1>
        <p className="mt-3 max-w-xl text-base text-offwhite/80">
          Book 1-on-1 skill sessions with fellow students at student-friendly rates.
        </p>
        <div className="mt-6">
          <Link
            to="/register"
            className="inline-block rounded-control bg-accent px-5 py-2.5 text-sm font-semibold text-offwhite hover:opacity-90"
          >
            Get started
          </Link>
        </div>
      </section>
    </PageShell>
  );
}
