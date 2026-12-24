import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import Spinner from '../components/common/Spinner';
import api from '../api/axios';

const STEPS = [
  { title: '1. Pick a skill', desc: 'Search peer-taught skills or view your personalised matches.' },
  { title: '2. Book a slot', desc: 'Choose a 60-minute IST slot and see the upfront price.' },
  { title: '3. Pay in test mode', desc: 'Confirm your booking securely with Razorpay test checkout.' },
  { title: '4. Rate & earn', desc: 'Mark attendance, rate your teacher, and earn a 2–5% discount.' },
];

function getInitials(name) {
  return String(name || 'S')
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() || '')
    .join('');
}

export default function Home() {
  const navigate = useNavigate();
  const [headerQuery, setHeaderQuery] = useState('');
  const [heroQuery, setHeroQuery] = useState('');
  const [featured, setFeatured] = useState([]);
  const [loadingFeatured, setLoadingFeatured] = useState(true);

  useEffect(() => {
    let active = true;
    api
      .get('/public/featured-teachers')
      .then((res) => {
        if (active) setFeatured(res.data.items || []);
      })
      .catch(() => {
        if (active) setFeatured([]);
      })
      .finally(() => {
        if (active) setLoadingFeatured(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const goToSearch = (query) => {
    const trimmed = query.trim();
    navigate(trimmed ? `/search?q=${encodeURIComponent(trimmed)}` : '/search');
  };

  const handleHeaderSearch = (e) => {
    e.preventDefault();
    goToSearch(headerQuery);
  };

  const handleHeroSearch = (e) => {
    e.preventDefault();
    goToSearch(heroQuery);
  };

  const placeholderCount = featured.length < 6 ? Math.min(3, 6 - featured.length) : 0;

  return (
    <div className="min-h-screen w-full bg-charcoal text-offwhite">
      <div className="mx-auto max-w-6xl space-y-10 px-4 py-6">
        <div className="rounded-[28px] bg-offwhite px-6 py-6 text-charcoal sm:px-10 sm:py-8">
            <div className="flex items-center justify-between gap-4">
              <div className="hidden items-center gap-5 text-xs font-semibold text-charcoal/80 sm:flex">
                <Link to="/search" className="hover:text-charcoal">
                  Find a skill
                </Link>
                <a href="#how-it-works" className="hover:text-charcoal">
                  How it works
                </a>
                <Link to="/profile" className="hover:text-charcoal">
                  For teachers
                </Link>
              </div>

              <Link to="/" className="font-serif text-xl font-semibold tracking-tight text-charcoal">
                SkillXchange
              </Link>

              <div className="flex items-center gap-3">
                <form onSubmit={handleHeaderSearch} className="relative hidden sm:block">
                  <svg
                    xmlns="http://www.w3.org/2000/svg"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-charcoal/50"
                    aria-hidden="true"
                  >
                    <circle cx="11" cy="11" r="8" />
                    <path d="m21 21-4.3-4.3" />
                  </svg>
                  <input
                    type="search"
                    value={headerQuery}
                    onChange={(e) => setHeaderQuery(e.target.value)}
                    placeholder="Search skills..."
                    className="w-40 rounded-full border border-charcoal/20 bg-offwhite py-1.5 pl-8 pr-3 text-xs text-charcoal placeholder:text-charcoal/45 focus:border-accent focus:outline-none"
                  />
                </form>

                <Link to="/login" className="text-xs font-semibold text-charcoal/80 hover:text-charcoal">
                  Log in
                </Link>
                <Link
                  to="/register"
                  className="rounded-control bg-charcoal px-3.5 py-1.5 text-xs font-semibold text-offwhite hover:opacity-90"
                >
                  Sign up
                </Link>
              </div>
            </div>

            <div className="mt-8 flex justify-center">
              <Link
                to="/search"
                className="inline-flex items-center gap-2 rounded-full border border-charcoal/15 px-3 py-1 text-xs text-charcoal/80 hover:border-charcoal/30"
              >
                <span className="rounded-full bg-accent/15 px-2 py-0.5 font-semibold text-accent">
                  New
                </span>
                <span>New teachers keep 100% of their first session</span>
                <span aria-hidden="true">→</span>
              </Link>
            </div>

            <div className="mx-auto mt-6 max-w-2xl text-center">
              <h1 className="font-serif text-3xl font-semibold leading-tight tracking-tight text-charcoal sm:text-5xl">
                Learn from peers.
                <br />
                Teach what you know.
              </h1>
              <p className="mt-3 text-sm text-charcoal/70 sm:text-base">
                Book 1-on-1 skill sessions with fellow students at student-friendly rates.
              </p>

              <form
                onSubmit={handleHeroSearch}
                className="mt-6 flex flex-col gap-2 sm:flex-row sm:items-center"
              >
                <input
                  type="text"
                  value={heroQuery}
                  onChange={(e) => setHeroQuery(e.target.value)}
                  placeholder="What do you want to learn?"
                  className="w-full flex-1 rounded-full border border-charcoal/20 bg-offwhite px-5 py-3 text-sm text-charcoal placeholder:text-charcoal/45 focus:border-accent focus:outline-none focus:ring-2 focus:ring-accent/30"
                />
                <button
                  type="submit"
                  className="rounded-full bg-charcoal px-6 py-3 text-sm font-semibold text-offwhite hover:opacity-90"
                >
                  Get started
                </button>
              </form>
            </div>

            {loadingFeatured ? (
              <div className="mt-10 flex justify-center py-6">
                <Spinner />
              </div>
            ) : (
              <div
                className={`mt-10 flex snap-x gap-4 overflow-x-auto pb-2 ${
                  featured.length < 4 ? 'justify-center' : ''
                }`}
              >
                {featured.map((item) => {
                  const teacherId = item.teacher?.id || item.teacher?._id;
                  return (
                    <Link
                      key={item.skill._id}
                      to={teacherId ? `/teachers/${teacherId}` : `/book/${item.skill._id}`}
                      className="relative flex aspect-[3/4] w-44 shrink-0 snap-start flex-col justify-between rounded-card bg-charcoal p-4 text-offwhite hover:opacity-95"
                    >
                      <div className="flex justify-end">
                        <svg
                          xmlns="http://www.w3.org/2000/svg"
                          viewBox="0 0 24 24"
                          fill="none"
                          stroke="currentColor"
                          strokeWidth="2"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          className="h-4 w-4 text-offwhite/80"
                          aria-hidden="true"
                        >
                          <path d="M7 17 17 7" />
                          <path d="M7 7h10v10" />
                        </svg>
                      </div>

                      <div className="flex items-center justify-center">
                        <span className="font-serif text-4xl font-semibold text-offwhite/20">
                          {getInitials(item.teacher?.name)}
                        </span>
                      </div>

                      <div>
                        <p className="truncate text-sm font-semibold text-offwhite">
                          {item.teacher?.name || 'Student'}
                        </p>
                        <p className="truncate text-xs text-offwhite/70">{item.skill.name}</p>
                      </div>
                    </Link>
                  );
                })}
                {Array.from({ length: placeholderCount }).map((_, idx) => (
                  <Link
                    key={`placeholder-${idx}`}
                    to="/register"
                    className="flex aspect-[3/4] w-44 shrink-0 snap-start flex-col justify-between rounded-card border border-dashed border-charcoal/25 bg-transparent p-4 text-charcoal hover:border-charcoal/45"
                  >
                    <div className="flex justify-end">
                      <span className="text-base font-semibold text-charcoal/40" aria-hidden="true">
                        +
                      </span>
                    </div>
                    <div>
                      <p className="text-sm font-semibold text-charcoal">Be the first to teach</p>
                      <p className="mt-1 text-xs text-charcoal/60">
                        Add a skill and get your first student
                      </p>
                    </div>
                  </Link>
                ))}
              </div>
            )}
          </div>

          <section id="how-it-works" className="space-y-4 px-2">
            <h2 className="text-xl font-semibold text-offwhite">How it works</h2>
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {STEPS.map((step) => (
                <div
                  key={step.title}
                  className="rounded-card border border-offwhite/15 bg-charcoal p-5"
                >
                  <h3 className="text-sm font-semibold text-offwhite">{step.title}</h3>
                  <p className="mt-1.5 text-xs text-offwhite/75">{step.desc}</p>
                </div>
              ))}
            </div>
          </section>

          <p className="py-4 text-center text-xs text-offwhite/50">
            SkillXchange · Students teaching students
          </p>
      </div>
    </div>
  );
}
