import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import PageShell from '../components/layout/PageShell';

const ICON_PROPS = {
  width: 20,
  height: 20,
  viewBox: '0 0 24 24',
  fill: 'none',
  stroke: 'currentColor',
  strokeWidth: 1.6,
  strokeLinecap: 'round',
  strokeLinejoin: 'round',
  'aria-hidden': true,
};

const LOOP = [
  { n: '01', t: 'Pick a skill' },
  { n: '02', t: 'Learn from a mentor' },
  { n: '03', t: 'Rate the session, 2-5% off the next booking' },
  { n: '04', t: 'Teach your skill and earn' },
];

const CATEGORIES = [
  {
    name: 'Programming',
    hint: 'Python and data structures',
    icon: (
      <svg {...ICON_PROPS}>
        <path d="m9 7-5 5 5 5" />
        <path d="m15 7 5 5-5 5" />
      </svg>
    ),
  },
  {
    name: 'Design',
    hint: 'Figma and UI systems',
    icon: (
      <svg {...ICON_PROPS}>
        <path d="m12 3 9 5-9 5-9-5 9-5z" />
        <path d="m3 13 9 5 9-5" />
      </svg>
    ),
  },
  {
    name: 'Maths',
    hint: 'Linear algebra and exam prep',
    icon: (
      <svg {...ICON_PROPS}>
        <path d="M18 5H7l6 7-6 7h11" />
      </svg>
    ),
  },
  {
    name: 'Music',
    hint: 'Guitar, chords and first songs',
    icon: (
      <svg {...ICON_PROPS}>
        <circle cx="7" cy="18" r="2.6" />
        <circle cx="17" cy="15" r="2.6" />
        <path d="M9.6 18V7l10-2v10" />
      </svg>
    ),
  },
  {
    name: 'Photography',
    hint: 'Portrait light and editing',
    icon: (
      <svg {...ICON_PROPS}>
        <path d="M3 8.5h3l1.6-2.2h8.8L18 8.5h3v10H3z" />
        <circle cx="12" cy="13" r="3.2" />
      </svg>
    ),
  },
];

export default function Home() {
  const navigate = useNavigate();
  const [heroQuery, setHeroQuery] = useState('');

  const handleHeroSearch = (e) => {
    e.preventDefault();
    const trimmed = heroQuery.trim();
    navigate(trimmed ? `/search?q=${encodeURIComponent(trimmed)}` : '/search');
  };

  return (
    <PageShell>
      <section className="hero2 hero2--split">
        <div className="hero2__left">
          <Link to="/search" className="newpill">
            <b>New</b>
            <span>teachers keep 100% of their first session</span>
            <i aria-hidden="true">→</i>
          </Link>

          <h1>
            Learn from peers.
            <br />
            Teach what you know.
          </h1>

          <p className="hero2__body">
            Book 1-on-1 skill sessions with fellow students, at student rates.
          </p>

          <form onSubmit={handleHeroSearch} className="sform">
            <input
              type="text"
              value={heroQuery}
              onChange={(e) => setHeroQuery(e.target.value)}
              placeholder="What do you want to learn?"
              aria-label="Search skills"
            />
            <button type="submit" className="pill pill--solid">get started</button>
          </form>
        </div>

        <div className="hero2__art">
          <div className="collage">
            <div className="collage__grid" aria-hidden="true">
              <figure className="collage__t collage__t--a">
                <img src="/img/hero/hero-1.jpg" alt="" />
              </figure>
              <figure className="collage__t collage__t--b">
                <img src="/img/hero/hero-3.jpg" alt="" />
              </figure>
              <figure className="collage__t collage__t--c">
                <img src="/img/hero/hero-2.jpg" alt="" />
              </figure>
              <figure className="collage__t collage__t--d">
                <img src="/img/hero/hero-4.jpg" alt="" />
              </figure>
              <figure className="collage__t collage__t--e">
                <img src="/img/hero/hero-3.jpg" alt="" />
              </figure>
              <figure className="collage__t collage__t--f">
                <img src="/img/hero/hero-1.jpg" alt="" />
              </figure>
              <figure className="collage__t collage__t--g">
                <img src="/img/hero/hero-4.jpg" alt="" />
              </figure>
            </div>
          </div>
        </div>
      </section>

      <section className="browse">
        <div className="loop">
          <p className="loop__line">Book as a learner, earn as a teacher.</p>
          <ol className="loop__steps">
            {LOOP.map((step) => (
              <li key={step.n} className="loop__step">
                <span className="loop__n">{step.n}</span>
                <span className="loop__t">{step.t}</span>
              </li>
            ))}
          </ol>
        </div>

        <div className="browse__head">
          <span className="rule" />
          <h2>Browse by skill</h2>
        </div>

        <div className="browse__grid">
          {CATEGORIES.map((cat) => (
            <Link
              key={cat.name}
              to={`/search?q=${encodeURIComponent(cat.name)}`}
              className="browsecard"
            >
              <span className="browsecard__icon">{cat.icon}</span>
              <span className="browsecard__name">{cat.name}</span>
              <span className="browsecard__hint">{cat.hint}</span>
              <span className="browsecard__arrow" aria-hidden="true">
                →
              </span>
            </Link>
          ))}
        </div>
      </section>
    </PageShell>
  );
}
