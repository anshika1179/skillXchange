import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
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
    <div className="flex min-h-screen w-full items-center justify-center bg-charcoal px-4 py-8">
      <div className="w-full max-w-md rounded-[24px] bg-offwhite px-8 py-10 text-charcoal">
        <Link to="/" className="font-serif text-lg font-semibold tracking-tight text-charcoal">
          SkillXchange
        </Link>

        <h1 className="mt-4 font-serif text-2xl font-semibold text-charcoal">Welcome back</h1>
        <p className="mt-1 text-sm text-charcoal/70">Sign in to manage your sessions and skills.</p>

        <form onSubmit={handleSubmit} className="mt-6 space-y-4">
          {error && (
            <div className="rounded-control border border-charcoal/30 px-3 py-2 text-sm font-semibold text-charcoal">
              {error}
            </div>
          )}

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
    </div>
  );
}
