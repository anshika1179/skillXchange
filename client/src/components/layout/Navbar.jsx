import { Link } from 'react-router-dom';

export default function Navbar() {
  return (
    <header className="bg-charcoal text-offwhite">
      <nav className="mx-auto flex max-w-5xl items-center justify-between px-4 py-4">
        <Link to="/" className="text-lg font-semibold tracking-tight text-offwhite">
          SkillXchange
        </Link>
        <div className="flex items-center gap-6 text-sm">
          <Link to="/" className="text-offwhite/80 hover:text-offwhite">
            Home
          </Link>
          <Link
            to="/login"
            className="rounded-control bg-accent px-4 py-2 font-semibold text-offwhite hover:opacity-90"
          >
            Sign in
          </Link>
        </div>
      </nav>
    </header>
  );
}
