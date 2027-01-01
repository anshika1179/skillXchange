import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import PageShell from '../components/layout/PageShell';
import Input from '../components/common/Input';
import Button from '../components/common/Button';
import Select from '../components/common/Select';
import useAuth from '../hooks/useAuth';

const DEMO_ACCOUNTS = {
  admin: { email: 'admin@college.edu', password: 'password123' },
  student: { email: 'rohan@college.edu', password: 'password123' },
};

const ROLE_OPTIONS = [
  { value: '', label: 'Select role' },
  { value: 'admin', label: 'Admin' },
  { value: 'student', label: 'Student' },
];

export default function Login() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const fromState = location.state?.from;
  const from = fromState ? `${fromState.pathname}${fromState.search || ''}` : '/dashboard';

  const [form, setForm] = useState({ email: '', password: '' });
  const [role, setRole] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleChange = (e) => {
    setForm((prev) => ({ ...prev, [e.target.name]: e.target.value }));
    setError('');
  };

  const handleRoleChange = (e) => {
    const value = e.target.value;
    setRole(value);
    setError('');

    const demo = DEMO_ACCOUNTS[value];
    if (demo) {
      setForm({ email: demo.email, password: demo.password });
    }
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
    <PageShell full footer={false}>
      <div className="split">
        <aside className="split__media">
          <figure className="split__photo">
            <img src="/img/desk.jpg" alt="A desk with an open laptop, a stack of plum notebooks and an open notebook" width="512" height="316" />
          </figure>
        </aside>

        <section className="split__form">
          <div className="split__in">
            <span className="rule" />
            <span className="eyebrow">account</span>
            <h1>Sign <em>in.</em></h1>

        <form className="formcard" onSubmit={handleSubmit}>
          <Select
            id="role"
            name="role"
            label="Demo role"
            value={role}
            onChange={handleRoleChange}
            options={ROLE_OPTIONS}
          />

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

          <div className="text-right">
            <Link to="/forgot-password" className="text-xs font-semibold text-charcoal/80 underline hover:text-charcoal">
              Forgot password?
            </Link>
          </div>

          {error && <p className="mono" style={{ marginTop: 14, color: 'var(--accent)' }}>{error}</p>}

          <Button type="submit" loading={submitting} className="w-full">
            Sign in
          </Button>

          <p className="alt">
            New here? <Link to="/register">create an account</Link>
          </p>
        </form>
          </div>
        </section>
      </div>
    </PageShell>
  );
}
