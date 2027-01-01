import { useCallback, useEffect, useRef, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import api from '../../api/axios';
import useAuth from '../../hooks/useAuth';
import HeaderSearch from './HeaderSearch';
import ProfileMenu from './ProfileMenu';

const POLL_INTERVAL_MS = 60000;

// guest screens with no search in the header
const NO_SEARCH = new Set(['/', '/login', '/register', '/forgot-password', '/reset-password']);

export default function Navbar() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const dropdownRef = useRef(null);

  const [open, setOpen] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const fetchNotifications = useCallback(async ({ silent = false } = {}) => {
    if (!user) return;
    if (!silent) {
      setLoading(true);
      setError('');
    }
    try {
      const { data } = await api.get('/notifications');
      setNotifications(data.notifications || []);
      setUnreadCount(typeof data.unreadCount === 'number' ? data.unreadCount : 0);
    } catch {
      if (!silent) setError('Could not load notifications.');
    } finally {
      if (!silent) setLoading(false);
    }
  }, [user]);

  useEffect(() => {
    if (!user) {
      setNotifications([]);
      setUnreadCount(0);
      setOpen(false);
      return;
    }

    fetchNotifications();
    const timer = setInterval(() => {
      fetchNotifications({ silent: true });
    }, POLL_INTERVAL_MS);

    return () => clearInterval(timer);
  }, [user, fetchNotifications]);

  useEffect(() => {
    if (!open) return;
    const handleClickOutside = (event) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [open]);

  const handleToggle = () => {
    const nextOpen = !open;
    setOpen(nextOpen);
    if (nextOpen) fetchNotifications();
  };

  const handleNotificationClick = async (notification) => {
    if (!notification.read) {
      try {
        await api.post(`/notifications/${notification._id}/read`);
        setNotifications((prev) =>
          prev.map((item) => (item._id === notification._id ? { ...item, read: true } : item))
        );
        setUnreadCount((prev) => Math.max(0, prev - 1));
      } catch {
        // keep the list usable if mark-as-read fails
      }
    }

    setOpen(false);
    if (typeof notification.link === 'string' && notification.link.startsWith('/')) {
      navigate(notification.link);
    }
  };

  const handleLogout = async () => {
    setMobileOpen(false);
    await logout();
    navigate('/login', { replace: true });
  };

  return (
    <header className="site">
      <div className="site__in">
        <Link to="/" className="wordmark">skillxchange</Link>

        {user || !NO_SEARCH.has(location.pathname) ? <HeaderSearch /> : <span aria-hidden="true" />}

        <div className="site__cta">

          {user ? (
            <>
              <div className="relative" ref={dropdownRef}>
                <button
                  type="button"
                  onClick={handleToggle}
                  aria-label="Notifications"
                  aria-expanded={open}
                  className="bell"
                >
                  <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                    <path d="M18 8.6a6 6 0 1 0-12 0c0 6.4-2.6 8.2-2.6 8.2h17.2S18 15 18 8.6z" />
                    <path d="M13.7 20.6a2 2 0 0 1-3.4 0" />
                  </svg>
                  {unreadCount > 0 && <i />}
                </button>

                {open && (
                  <div className="panel" style={{ width: 320 }}>
                    <div className="panel__head">
                      <span className="mono">notifications</span>
                      {unreadCount > 0 && (
                        <span className="mono" style={{ color: 'var(--accent)' }}>{unreadCount} unread</span>
                      )}
                    </div>

                    <div style={{ maxHeight: 300, overflowY: 'auto' }}>
                      {loading && notifications.length === 0 ? (
                        <p className="mono panel__empty">loading</p>
                      ) : error ? (
                        <p className="mono panel__empty" style={{ color: 'var(--accent)' }}>{error}</p>
                      ) : notifications.length === 0 ? (
                        <p className="mono panel__empty">no notifications yet</p>
                      ) : (
                        <ul>
                          {notifications.map((item) => (
                            <li key={item._id} style={{ borderBottom: '1px solid var(--line)' }}>
                              <button
                                type="button"
                                onClick={() => handleNotificationClick(item)}
                                className="panel__row"
                              >
                                <span
                                  className="panel__dot"
                                  style={{ background: item.read ? 'transparent' : 'var(--accent)' }}
                                />
                                <span className="min-w-0 flex-1">
                                  <span
                                    className="block"
                                    style={{ fontSize: 14, lineHeight: 1.45, fontWeight: item.read ? 400 : 700 }}
                                  >
                                    {item.message}
                                  </span>
                                  {item.createdAt && (
                                    <span className="mono" style={{ display: 'block', marginTop: 5, fontSize: 9 }}>
                                      {new Date(item.createdAt).toLocaleString()}
                                    </span>
                                  )}
                                </span>
                              </button>
                            </li>
                          ))}
                        </ul>
                      )}
                    </div>
                  </div>
                )}
              </div>

              <ProfileMenu />
            </>
          ) : (
            <>
              <Link to="/login" className="mono loginlink" style={{ letterSpacing: '.16em' }}>log in</Link>
              <Link to="/register" className="pill pill--solid pill--sm">sign up</Link>
            </>
          )}

          {user && (
            <button
              type="button"
              className="burger"
              aria-label="Menu"
              onClick={() => setMobileOpen((v) => !v)}
            >
              <svg width="16" height="12" viewBox="0 0 16 12" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true">
                <path d="M0 1h16M0 6h16M0 11h16" />
              </svg>
            </button>
          )}
        </div>
      </div>

      {mobileOpen && user && (
        <div className="burger__panel">
          <Link to="/search" onClick={() => setMobileOpen(false)}>find a skill</Link>
          <Link to="/dashboard" onClick={() => setMobileOpen(false)}>dashboard</Link>
          <Link to="/sessions" onClick={() => setMobileOpen(false)}>sessions</Link>
          <button type="button" onClick={handleLogout}>log out</button>
        </div>
      )}
    </header>
  );
}
