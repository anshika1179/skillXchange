import { Link, useNavigate } from 'react-router-dom';
import useAuth from '../../hooks/useAuth';
import Button from '../common/Button';

export default function Navbar() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = async () => {
    await logout();
    navigate('/login', { replace: true });
  };

  return (
    <header className="bg-charcoal text-offwhite">
      <nav className="mx-auto flex max-w-5xl items-center justify-between px-4 py-4">
        <Link to="/" className="text-lg font-semibold tracking-tight text-offwhite">
          SkillXchange
        </Link>

        <div className="flex items-center gap-4 text-sm">
          {user ? (
            <>
              <Link to="/dashboard" className="text-offwhite/80 hover:text-offwhite">
                {user.name}
              </Link>
              <Button
                variant="outline"
                onClick={handleLogout}
                className="border-offwhite/30 text-offwhite hover:bg-offwhite/10"
              >
                Logout
              </Button>
            </>
          ) : (
            <>
              <Link to="/login" className="text-offwhite/80 hover:text-offwhite">
                Login
              </Link>
              <Link
                to="/register"
                className="rounded-control bg-accent px-4 py-2 font-semibold text-offwhite hover:opacity-90"
              >
                Register
              </Link>
            </>
          )}
        </div>
      </nav>
    </header>
  );
}
