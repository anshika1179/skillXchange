import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import Input from '../components/common/Input';
import Select from '../components/common/Select';
import Button from '../components/common/Button';
import useAuth from '../hooks/useAuth';

export default function Register() {
  const { register } = useAuth();
  const navigate = useNavigate();

  const [form, setForm] = useState({ name: '', email: '', role: 'student', password: '', confirmPassword: '' });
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
      await register({ name: form.name, email: form.email, role: form.role, password: form.password });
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
    <div className="flex min-h-screen w-full items-center justify-center bg-charcoal px-4 py-8">
      <div className="w-full max-w-md rounded-[24px] bg-offwhite px-8 py-10 text-charcoal">
        <Link to="/" className="font-serif text-lg font-semibold tracking-tight text-charcoal">
          SkillXchange
        </Link>

        <h1 className="mt-4 font-serif text-2xl font-semibold text-charcoal">Create your account</h1>
        <p className="mt-1 text-sm text-charcoal/70">Join SkillXchange as a student</p>

        <form onSubmit={handleSubmit} className="mt-6 space-y-4">
          {formError && (
            <div className="rounded-control border border-charcoal/30 px-3 py-2 text-sm font-semibold text-charcoal">
              {formError}
            </div>
          )}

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

          <Select
            id="role"
            name="role"
            label="Role"
            value={form.role}
            onChange={handleChange}
            options={[
              { value: 'student', label: 'Student' },
              { value: 'admin', label: 'Admin' },
            ]}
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
    </div>
  );
}
