import { useEffect, useState } from 'react';
import { NavLink, Outlet, Link, Navigate, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext.jsx';
import { Loading, EYEBROW } from '../ds/index.jsx';
import { useApi } from '../../lib/useApi.js';
import { INBOX_CHANGED } from './bits.jsx';

const LINKS = [
  { to: '/admin', label: 'Overview', end: true },
  { to: '/admin/slides', label: 'Carousel' },
  { to: '/admin/projects', label: 'Projects' },
  { to: '/admin/clients', label: 'Clients' },
  { to: '/admin/expertise', label: 'Expertise' },
  { to: '/admin/journal', label: 'Journal' },
  { to: '/admin/careers', label: 'Careers' },
  { to: '/admin/documents', label: 'Downloads' },
  { to: '/admin/enquiries', label: 'Enquiries' },
  { to: '/admin/applications', label: 'Applications' },
];

export default function AdminLayout() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const { pathname } = useLocation();
  // The counts fetch again on every page change and whenever an inbox says an
  // entry changed (INBOX_CHANGED), so reading one takes it off the badge.
  const [inboxNonce, setInboxNonce] = useState(0);
  useEffect(() => {
    const bump = () => setInboxNonce((n) => n + 1);
    window.addEventListener(INBOX_CHANGED, bump);
    return () => window.removeEventListener(INBOX_CHANGED, bump);
  }, []);
  const { data: stats } = useApi('/admin/stats', [pathname, inboxNonce]);
  // Each inbox carries its own unread count beside its name.
  const unreadFor = { Enquiries: stats?.enquiries?.new ?? 0, Applications: stats?.applications?.new ?? 0 };

  async function signOut() {
    await logout();
    navigate('/admin/login', { replace: true });
  }

  return (
    <div className="admin-theme min-h-screen" style={{ background: 'var(--bg-page)' }}>
      <header
        className="admin-band"
        style={{
          borderBottom: '1px solid var(--line-hairline)',
          background: 'var(--bg-void)',
          position: 'sticky',
          top: 0,
          zIndex: 40,
        }}
      >
        <div
          className="flex flex-wrap items-center justify-between gap-6"
          style={{ maxWidth: 'var(--max-w)', margin: '0 auto', padding: 'var(--sp-5) var(--page-pad)' }}
        >
          <div className="flex items-center gap-6">
            <Link to="/" title="View the public site">
              <img
                src="/assets/logo-bhanu-enterprise-dark.png"
                alt="Bhanu Enterprise"
                style={{ height: 15, width: 'auto', opacity: 0.95 }}
              />
            </Link>
            <span style={{ ...EYEBROW, color: 'var(--bone-500)' }}>Admin</span>
          </div>

          <nav className="flex flex-wrap items-center gap-8">
            {LINKS.map((l) => (
              <NavLink key={l.to} to={l.to} end={l.end}>
                {({ isActive }) => (
                  <span className="flex items-center gap-2">
                    <span
                      style={{
                        ...EYEBROW,
                        letterSpacing: '.2em',
                        color: isActive ? 'var(--accent)' : 'var(--bone-300)',
                        transition: 'var(--t-hover)',
                      }}
                    >
                      {l.label}
                    </span>
                    {unreadFor[l.label] > 0 && (
                      <span
                        style={{
                          font: '500 10px/1 var(--font-brand)',
                          color: 'var(--ink-900)',
                          background: 'var(--accent)',
                          padding: '3px 5px',
                        }}
                      >
                        {unreadFor[l.label]}
                      </span>
                    )}
                  </span>
                )}
              </NavLink>
            ))}
          </nav>

          <div className="flex items-center gap-5">
            <span style={{ ...EYEBROW, color: 'var(--bone-500)' }}>{user?.email}</span>
            <button
              type="button"
              onClick={signOut}
              style={{
                ...EYEBROW,
                letterSpacing: '.2em',
                color: 'var(--bone-300)',
                background: 'none',
                border: 'none',
                cursor: 'pointer',
                padding: 0,
              }}
            >
              Sign out
            </button>
          </div>
        </div>
      </header>

      <main style={{ maxWidth: 'var(--max-w)', margin: '0 auto', padding: 'var(--sp-16) var(--page-pad) var(--sp-32)' }}>
        <Outlet />
      </main>
    </div>
  );
}

/**
 * Gate for the admin section. Waits for /auth/me to answer before deciding, so
 * a signed-in admin refreshing the page isn't bounced to the login screen.
 */
export function RequireAuth({ children }) {
  const { user, checking } = useAuth();
  const location = useLocation();

  if (checking) {
    return (
      <div className="admin-theme">
        <div className="bh-page" style={{ paddingTop: 'var(--sp-40)' }}>
          <Loading label="Checking your session" />
        </div>
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/admin/login" state={{ from: location.pathname }} replace />;
  }

  return children;
}
