import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import PageShell from '../components/layout/PageShell';
import Input from '../components/common/Input';
import Button from '../components/common/Button';
import useAuth from '../hooks/useAuth';

export default function Login() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const from = location.state?.from?.pathname || '/dashboard';

  const [form, setForm] = useState({ email: '', password: '' });
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleChange = (e) => {
    setForm((prev) => ({ ...prev, [e.target.name]: e.target.value }));
    setError('');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.email.trim() || !form.password) {
      setError('Email and password are required');
      return;
    }

    setSubmitting(true);
    try {
      await login({ email: form.email, password: form.password });
      navigate(from, { replace: true });
    } catch (err) {
      setError(err.response?.data?.error?.message || 'Invalid email or password');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <PageShell>
      <div className="mx-auto max-w-md overflow-hidden rounded-card border border-charcoal/15 bg-offwhite">
        <div className="bg-charcoal px-6 py-5 text-offwhite">
          <h1 className="text-xl font-semibold">Sign in</h1>
          <p className="mt-1 text-xs text-offwhite/80">Welcome back to SkillXchange</p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4 p-6">
          {error && <p className="text-sm font-semibold text-charcoal">{error}</p>}

          <Input
            id="email"
            name="email"
            type="email"
            label="Email"
            value={form.email}
            onChange={handleChange}
            placeholder="you@college.edu"
          />

          <Input
            id="password"
            name="password"
            type="password"
            label="Password"
            value={form.password}
            onChange={handleChange}
          />

          <Button type="submit" loading={submitting} className="w-full">
            Sign in
          </Button>

          <p className="text-center text-xs text-charcoal/70">
            New here?{' '}
            <Link to="/register" className="font-semibold text-charcoal underline">
              Create an account
            </Link>
          </p>
        </form>
      </div>
    </PageShell>
  );
}
