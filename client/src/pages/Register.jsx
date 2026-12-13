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
    <PageShell>
      <div className="mx-auto max-w-md overflow-hidden rounded-card border border-charcoal/15 bg-offwhite">
        <div className="bg-charcoal px-6 py-5 text-offwhite">
          <h1 className="text-xl font-semibold">Create your account</h1>
          <p className="mt-1 text-xs text-offwhite/80">Join SkillXchange as a student</p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4 p-6">
          {formError && <p className="text-sm font-semibold text-charcoal">{formError}</p>}

          <Input
            id="name"
            name="name"
            label="Full name"
            value={form.name}
            onChange={handleChange}
            error={fields.name}
            placeholder="Anshika Rai"
          />

          <Input
            id="email"
            name="email"
            type="email"
            label="Email"
            value={form.email}
            onChange={handleChange}
            error={fields.email}
            placeholder="you@college.edu"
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

          <Button type="submit" loading={submitting} className="w-full">
            Create account
          </Button>

          <p className="text-center text-xs text-charcoal/70">
            Already have an account?{' '}
            <Link to="/login" className="font-semibold text-charcoal underline">
              Sign in
            </Link>
          </p>
        </form>
      </div>
    </PageShell>
  );
}
