import { useState } from 'react';
import { Navigate, useLocation, useNavigate } from 'react-router-dom';
import { Button, Input, Notice, EYEBROW } from '../../components/ds/index.jsx';
import { useAuth } from '../../context/AuthContext.jsx';

export default function Login() {
  const { user, checking, login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState(null);
  const [busy, setBusy] = useState(false);

  if (!checking && user) {
    return <Navigate to={location.state?.from ?? '/admin'} replace />;
  }

  async function onSubmit(e) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      await login(email, password);
      navigate(location.state?.from ?? '/admin', { replace: true });
    } catch (err) {
      setError(err.message);
      setBusy(false);
    }
  }

  return (
    <div
      className="admin-theme flex min-h-screen items-center justify-center"
      style={{ background: 'var(--bg-page)', padding: 'var(--sp-8)' }}
    >
      <div
        className="bh-chamfer w-full"
        style={{
          maxWidth: 420,
          border: '1px solid var(--line-strong)',
          background: 'var(--bg-card)',
          padding: 'var(--sp-16) var(--sp-12)',
        }}
      >
        {/* The original wordmark is drawn for a dark ground, so it sits on a
            cocoa plate, as it does in the site's header. */}
        <span style={{ display: 'inline-block', background: 'var(--void)', padding: '12px 16px' }}>
          <img
            src="/assets/logo-bhanu-enterprise-dark.png"
            alt="Bhanu Enterprise"
            style={{ height: 16, width: 'auto', display: 'block' }}
          />
        </span>

        <h1
          style={{
            margin: 'var(--sp-10) 0 0',
            font: 'var(--w-light) var(--fs-h2)/1.1 var(--font-display)',
            letterSpacing: 'var(--ls-display)',
            color: 'var(--bone-100)',
          }}
        >
          Sign in
        </h1>
        <p style={{ marginTop: 'var(--sp-3)', ...EYEBROW, color: 'var(--bone-500)' }}>
          Studio administration
        </p>

        <form method="post" onSubmit={onSubmit} style={{ marginTop: 'var(--sp-12)' }} noValidate>
          {error && <Notice tone="danger" style={{ marginBottom: 'var(--sp-8)' }}>{error}</Notice>}

          <Input
            label="Email"
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            autoComplete="username"
            required
          />
          <Input
            label="Password"
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            autoComplete="current-password"
            required
            style={{ marginTop: 'var(--sp-8)' }}
          />

          <Button
            chamfer
            fullWidth
            type="submit"
            disabled={busy}
            style={{ marginTop: 'var(--sp-12)' }}
            onClick={undefined}
          >
            {busy ? 'Signing in…' : 'Sign in'}
          </Button>
        </form>
      </div>
    </div>
  );
}
