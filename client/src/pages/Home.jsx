import { useEffect, useRef, useState } from 'react';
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
  { n: '01', t: 'Pick a skill to learn' },
  { n: '02', t: 'Pick a mentor for that skill' },
  { n: '03', t: 'Book a session' },
  { n: '04', t: 'Give feedback' },
  { n: '05', t: 'Get 2-5% off the next booking' },
];

// rough scratch marks that rub the big line off as the section scrolls
const SCRATCH = (() => {
  let seed = 20270101;
  const rnd = () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };

  const strokes = [];
  for (let i = 0; i < 120; i += 1) {
    const y = 18 + rnd() * 264;
    const len = 130 + rnd() * 190;
    const x0 = rnd() * (1000 - len);
    const flip = rnd() < 0.22;
    const pts = [];
    for (let s = 0; s <= 7; s += 1) {
      const along = flip ? len - (len * s) / 7 : (len * s) / 7;
      pts.push(`${Math.round(x0 + along)},${Math.round(y + (rnd() - 0.5) * 9)}`);
    }
    strokes.push({
      d: `M${pts.join(' L')}`,
      w: 6 + rnd() * 11,
      o: rnd() < 0.25 ? 0.55 : 1,
      k: (0.22 + (x0 / 1000) * 0.3 + rnd() * 0.05).toFixed(3),
    });
  }

  const flakes = [];
  for (let i = 0; i < 70; i += 1) {
    const cx = Math.round(rnd() * 1000);
    const cy = Math.round(12 + rnd() * 276);
    flakes.push({
      cx,
      cy,
      rx: Math.round(4 + rnd() * 7),
      ry: Math.round(1.4 + rnd() * 2.6),
      rot: Math.round(rnd() * 180),
      k: (0.22 + rnd() * 0.34).toFixed(3),
    });
  }

  return { strokes, flakes };
})();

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
    name: 'Thinking',
    hint: 'Logic, puzzles and structured reasoning',
    icon: (
      <svg {...ICON_PROPS}>
        <path d="M12 3a6 6 0 0 0-3.4 10.9V16h6.8v-2.1A6 6 0 0 0 12 3z" />
        <path d="M9.6 19h4.8" />
        <path d="M10.4 21.5h3.2" />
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
    name: 'Computer Network',
    hint: 'Networks, protocols and addressing',
    icon: (
      <svg {...ICON_PROPS}>
        <circle cx="12" cy="5" r="2.4" />
        <circle cx="5" cy="18" r="2.4" />
        <circle cx="19" cy="18" r="2.4" />
        <path d="M12 7.4v3.4M12 10.8 6.4 15.7M12 10.8l5.6 4.9" />
      </svg>
    ),
  },
  {
    name: 'Operating System',
    hint: 'Processes, memory and scheduling',
    icon: (
      <svg {...ICON_PROPS}>
        <rect x="3" y="4" width="18" height="16" rx="2.4" />
        <path d="M3 8.6h18" />
        <path d="m7.4 12.4 2 2-2 2" />
        <path d="M12 16.4h4.4" />
      </svg>
    ),
  },
  {
    name: 'Quant Reasoning',
    hint: 'Aptitude, numbers and speed',
    icon: (
      <svg {...ICON_PROPS}>
        <path d="M4 20V11" />
        <path d="M10 20V5" />
        <path d="M16 20v-6" />
        <path d="M22 20H2" />
      </svg>
    ),
  },
];

export default function Home() {
  const navigate = useNavigate();
  const [heroQuery, setHeroQuery] = useState('');
  const stageRef = useRef(null);
  const loopRef = useRef(null);
  const stackRef = useRef(null);
  const tailRef = useRef(null);

  useEffect(() => {
    const stage = stageRef.current;
    const loop = loopRef.current;
    if (!stage || !loop) return;

    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
    if (reduced.matches) return;

    loop.classList.add('is-live');
    let frame = 0;

    const place = () => {
      const centred = Math.round((window.innerHeight - loop.offsetHeight) / 2);
      loop.style.setProperty('--pin', `${Math.max(88, centred)}px`);
    };

    const paint = () => {
      frame = 0;
      const rect = stage.getBoundingClientRect();
      const travel = Math.max(1, rect.height - window.innerHeight);
      const progress = Math.min(1, Math.max(0, -rect.top / travel));
      loop.style.setProperty('--p', progress.toFixed(3));
    };

    const onScroll = () => {
      if (!frame) frame = window.requestAnimationFrame(paint);
    };

    place();
    paint();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', place);
    window.addEventListener('resize', onScroll);

    return () => {
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', place);
      window.removeEventListener('resize', onScroll);
      if (frame) window.cancelAnimationFrame(frame);
    };
  }, []);

  useEffect(() => {
    const stack = stackRef.current;
    const tail = tailRef.current;
    if (!stack || !tail) return;

    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');

    const size = () => {
      const cards = stack.querySelectorAll('.browsecard');
      if (!cards.length) return;

      if (reduced.matches || cards.length < 2) {
        stack.style.removeProperty('--top');
        tail.style.height = '0px';
        return;
      }

      const step = parseFloat(getComputedStyle(cards[0]).getPropertyValue('--step')) || 16;
      const gap = parseFloat(getComputedStyle(stack).rowGap) || 0;
      const last = cards[cards.length - 1];
      let tallest = 0;
      let sum = 0;
      cards.forEach((card) => {
        tallest = Math.max(tallest, card.offsetHeight);
        sum += card.offsetHeight;
      });

      const vh = window.innerHeight;
      const pile = step * (cards.length - 1) + tallest;
      const pin = Math.max(96, Math.round((vh - pile) / 2));
      stack.style.setProperty('--top', `${pin}px`);

      // smallest tail that still lets the last card reach its pinned top
      tail.style.height = '0px';
      const stackTop = stack.getBoundingClientRect().top + window.scrollY;
      const lastTop = stackTop + sum - last.offsetHeight + gap * (cards.length - 1);
      const needs = lastTop - (pin + step * (cards.length - 1));
      const has = document.documentElement.scrollHeight - vh;
      tail.style.height = `${Math.max(0, Math.round(needs - has + 4))}px`;
    };

    size();
    window.addEventListener('resize', size);
    reduced.addEventListener('change', size);
    if (document.fonts) document.fonts.ready.then(size).catch(() => {});

    return () => {
      window.removeEventListener('resize', size);
      reduced.removeEventListener('change', size);
    };
  }, []);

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
        <div className="loopstage" ref={stageRef}>
          <div className="loop" ref={loopRef}>
            <div className="loop__inner">
            <div className="loop__scratch">
              <p className="loop__line">Book as a learner, earn as a teacher.</p>
              <svg
                className="scratch"
                viewBox="0 0 1000 300"
                preserveAspectRatio="none"
                aria-hidden="true"
              >
                {SCRATCH.strokes.map((stroke) => (
                  <path
                    key={stroke.d}
                    d={stroke.d}
                    pathLength="1"
                    vectorEffect="non-scaling-stroke"
                    style={{ '--k': stroke.k, '--sw': stroke.w, opacity: stroke.o }}
                  />
                ))}
                {SCRATCH.flakes.map((flake) => (
                  <ellipse
                    key={`${flake.cx}-${flake.cy}-${flake.rot}`}
                    cx={flake.cx}
                    cy={flake.cy}
                    rx={flake.rx}
                    ry={flake.ry}
                    transform={`rotate(${flake.rot} ${flake.cx} ${flake.cy})`}
                    style={{ '--k': flake.k }}
                  />
                ))}
              </svg>
            </div>
            <ol className="loop__steps">
              {LOOP.map((step, i) => (
                <li
                  key={step.n}
                  className="loop__step"
                  style={{ '--s': (0.56 + i * 0.05).toFixed(2) }}
                >
                  <span className="loop__n">{step.n}</span>
                  <span className="loop__t">{step.t}</span>
                </li>
              ))}
            </ol>
            </div>
          </div>
        </div>

        <div className="browse__head">
          <span className="rule" />
          <h2>Browse by skill or by username</h2>
        </div>

        <div className="stack" ref={stackRef}>
          {CATEGORIES.map((cat, i) => (
            <Link
              key={cat.name}
              to={`/search?q=${encodeURIComponent(cat.name)}`}
              className="browsecard"
              style={{ '--i': i }}
            >
              <span className="browsecard__icon">{cat.icon}</span>
              <span className="browsecard__body">
                <span className="browsecard__name">{cat.name}</span>
                <span className="browsecard__hint">{cat.hint}</span>
              </span>
              <span className="browsecard__arrow" aria-hidden="true">
                →
              </span>
            </Link>
          ))}
          <div
            className="browsecard browsecard--end"
            style={{ '--i': CATEGORIES.length }}
          >
            <span className="browsecard__icon">
              <svg {...ICON_PROPS}>
                <path d="M12 6v12" />
                <path d="M6 12h12" />
              </svg>
            </span>
            <span className="browsecard__body">
              <span className="browsecard__name">and many more...</span>
            </span>
          </div>
          <div className="stack__tail" ref={tailRef} aria-hidden="true" />
        </div>
      </section>
    </PageShell>
  );
}
