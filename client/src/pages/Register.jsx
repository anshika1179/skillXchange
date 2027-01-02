import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import PageShell from '../components/layout/PageShell';
import Input from '../components/common/Input';
import Button from '../components/common/Button';
import useAuth from '../hooks/useAuth';

export default function Register() {
  const { register } = useAuth();
  const navigate = useNavigate();

  const [form, setForm] = useState({ name: '', email: '', password: '', confirmPassword: '' });
  const [fields, setFields] = useState({});
  const [formError, setFormError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleChange = (e) => {
    setForm((prev) => ({ ...prev, [e.target.name]: e.target.value }));
    setFields((prev) => ({ ...prev, [e.target.name]: '' }));
    setFormError('');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const nextFields = {};
    if (!form.name.trim()) nextFields.name = 'Name is required';
    if (!form.email.trim()) nextFields.email = 'Email is required';
    if (form.password.length < 8) nextFields.password = 'Password must be at least 8 characters';
    if (form.password !== form.confirmPassword) nextFields.confirmPassword = 'Passwords do not match';

    if (Object.keys(nextFields).length > 0) {
      setFields(nextFields);
      return;
    }

    setSubmitting(true);
    try {
      await register({ name: form.name, email: form.email, password: form.password });
      navigate('/dashboard', { replace: true });
    } catch (err) {
      const errData = err.response?.data?.error;
      if (errData?.fields) {
        setFields(errData.fields);
      } else {
        setFormError(errData?.message || 'Could not create account');
      }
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
            <h1>Create your <em>account.</em></h1>

            <form className="formcard" onSubmit={handleSubmit}>
              <Input
                id="name"
                name="name"
                label="Full name"
                value={form.name}
                onChange={handleChange}
                error={fields.name}
                placeholder="Alex Morgan"
              />

              <Input
                id="email"
                name="email"
                type="email"
                label="Email"
                value={form.email}
                onChange={handleChange}
                error={fields.email}
                placeholder="alex@example.com"
              />

              <Input
                id="password"
                name="password"
                type="password"
                label="Password"
                value={form.password}
                onChange={handleChange}
                error={fields.password}
                placeholder="At least 8 characters"
              />

              <Input
                id="confirmPassword"
                name="confirmPassword"
                type="password"
                label="Confirm password"
                value={form.confirmPassword}
                onChange={handleChange}
                error={fields.confirmPassword}
              />

              {formError && <p className="mono" style={{ marginTop: 14, color: 'var(--accent)' }}>{formError}</p>}

              <Button type="submit" loading={submitting} className="w-full">
                Create account
              </Button>

              <p className="alt">
                Already have an account? <Link to="/login">sign in</Link>
              </p>
            </form>
          </div>
        </section>
      </div>
    </PageShell>
  );
}
