import { Link } from 'react-router-dom';
import PageShell from '../components/layout/PageShell';

const STEPS = [
  { title: '1. Pick a skill', desc: 'Search peer-taught skills or view your personalised matches.' },
  { title: '2. Book a slot', desc: 'Choose a 60-minute IST slot and see the upfront price.' },
  { title: '3. Pay in test mode', desc: 'Confirm your booking securely with Razorpay test checkout.' },
  { title: '4. Rate & earn', desc: 'Mark attendance, rate your teacher, and earn a 2–5% discount.' },
];

export default function Home() {
  return (
    <PageShell>
      <div className="space-y-10">
        <section className="rounded-card bg-charcoal px-8 py-12 text-offwhite">
          <h1 className="text-3xl font-semibold tracking-tight">
            Learn from peers. Teach what you know.
          </h1>
          <p className="mt-3 max-w-xl text-base text-offwhite/80">
            Book 1-on-1 skill sessions with fellow students at student-friendly rates.
          </p>
          <div className="mt-6 flex flex-wrap gap-3">
            <Link
              to="/register"
              className="inline-block rounded-control bg-accent px-5 py-2.5 text-sm font-semibold text-offwhite hover:opacity-90"
            >
              Get started
            </Link>
            <Link
              to="/search"
              className="inline-block rounded-control border border-offwhite/30 px-5 py-2.5 text-sm font-semibold text-offwhite hover:bg-offwhite/10"
            >
              Browse skills
            </Link>
          </div>
        </section>

        <section className="space-y-4">
          <h2 className="text-xl font-semibold text-charcoal">How it works</h2>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {STEPS.map((step) => (
              <div
                key={step.title}
                className="rounded-card border border-charcoal/15 bg-offwhite p-5"
              >
                <h3 className="text-sm font-semibold text-charcoal">{step.title}</h3>
                <p className="mt-1.5 text-xs text-charcoal/75">{step.desc}</p>
              </div>
            ))}
          </div>
        </section>
      </div>
    </PageShell>
  );
}
