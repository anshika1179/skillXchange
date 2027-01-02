import { useRef, useState } from 'react';
import Avatar from '../common/Avatar';
import Button from '../common/Button';
import Input from '../common/Input';
import Select from '../common/Select';
import api from '../../api/axios';

const GENDER_OPTIONS = [
  { value: '', label: 'Select gender' },
  { value: 'female', label: 'Female' },
  { value: 'male', label: 'Male' },
  { value: 'other', label: 'Other' },
  { value: 'prefer-not-to-say', label: 'Prefer not to say' },
];

const YEAR_OPTIONS = [
  { value: '', label: 'Select year' },
  { value: '1', label: '1st year' },
  { value: '2', label: '2nd year' },
  { value: '3', label: '3rd year' },
  { value: '4', label: '4th year' },
];

const USERNAME_RE = /^[a-z0-9_]{3,20}$/;
const PHONE_RE = /^[0-9]{10,15}$/;
const MAX_FILE_BYTES = 2 * 1024 * 1024;
const AVATAR_MAX_CHARS = 200000;
const AVATAR_MAX_PX = 320;

function toDateInput(value) {
  if (!value) return '';
  return String(value).slice(0, 10);
}

function cleanPhone(value) {
  return value.replace(/[\s()-]/g, '');
}

function cleanUsername(value) {
  return value.trim().toLowerCase().replace(/^@/, '');
}

// Downscales the picked photo in the browser so the stored image stays small.
function readAsAvatar(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('read failed'));
    reader.onload = () => {
      const image = new Image();
      image.onerror = () => reject(new Error('decode failed'));
      image.onload = () => {
        const scale = Math.min(1, AVATAR_MAX_PX / Math.max(image.width, image.height));
        const width = Math.max(1, Math.round(image.width * scale));
        const height = Math.max(1, Math.round(image.height * scale));
        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        ctx.fillStyle = '#F5F3EE';
        ctx.fillRect(0, 0, width, height);
        ctx.drawImage(image, 0, 0, width, height);
        resolve(canvas.toDataURL('image/jpeg', 0.85));
      };
      image.src = reader.result;
    };
    reader.readAsDataURL(file);
  });
}

export default function ProfileDetailsForm({ user, onSaved }) {
  const [form, setForm] = useState({
    name: user.name || '',
    username: user.username || '',
    phone: user.phone || '',
    gender: user.gender || '',
    dateOfBirth: toDateInput(user.dateOfBirth),
    studyYear: user.studyYear || '',
  });
  const [avatar, setAvatar] = useState(user.avatar || '');
  const [fields, setFields] = useState({});
  const [formError, setFormError] = useState('');
  const [status, setStatus] = useState('');
  const [saving, setSaving] = useState(false);
  const fileRef = useRef(null);

  const handleChange = (e) => {
    setForm((prev) => ({ ...prev, [e.target.name]: e.target.value }));
    setFields((prev) => ({ ...prev, [e.target.name]: '' }));
    setStatus('');
  };

  const handlePhoto = async (e) => {
    const file = e.target.files && e.target.files[0];
    e.target.value = '';
    if (!file) return;

    if (!['image/png', 'image/jpeg', 'image/webp'].includes(file.type)) {
      setFields((prev) => ({ ...prev, avatar: 'Pick a PNG, JPG or WebP image' }));
      return;
    }
    if (file.size > MAX_FILE_BYTES) {
      setFields((prev) => ({ ...prev, avatar: 'Photo must be under 2 MB' }));
      return;
    }

    try {
      const dataUrl = await readAsAvatar(file);
      if (dataUrl.length > AVATAR_MAX_CHARS) {
        setFields((prev) => ({ ...prev, avatar: 'Photo is too large, try a smaller one' }));
        return;
      }
      setAvatar(dataUrl);
      setFields((prev) => ({ ...prev, avatar: '' }));
      setStatus('');
    } catch {
      setFields((prev) => ({ ...prev, avatar: 'Could not read that image' }));
    }
  };

  const validate = () => {
    const next = {};
    if (!form.name.trim()) {
      next.name = 'Name is required';
    } else if (form.name.trim().length < 2) {
      next.name = 'Name must be at least 2 characters';
    }

    const username = cleanUsername(form.username);
    if (username && !USERNAME_RE.test(username)) {
      next.username = 'Use 3 to 20 letters, numbers or underscores';
    }

    const phone = cleanPhone(form.phone);
    if (phone && !PHONE_RE.test(phone)) {
      next.phone = 'Enter a phone number with 10 to 15 digits';
    }

    if (form.dateOfBirth) {
      const dob = new Date(form.dateOfBirth);
      if (Number.isNaN(dob.getTime())) {
        next.dateOfBirth = 'Enter a valid date';
      } else if (dob.getTime() > Date.now()) {
        next.dateOfBirth = 'Date of birth cannot be in the future';
      } else if (dob.getFullYear() < 1900) {
        next.dateOfBirth = 'Enter a year after 1900';
      }
    }

    return next;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const next = validate();
    if (Object.keys(next).length > 0) {
      setFields(next);
      setStatus('');
      return;
    }

    setSaving(true);
    setFormError('');
    setStatus('');
    try {
      const { data } = await api.patch('/users/me', {
        name: form.name.trim(),
        username: cleanUsername(form.username),
        phone: cleanPhone(form.phone),
        gender: form.gender,
        dateOfBirth: form.dateOfBirth,
        studyYear: form.studyYear,
        avatar,
      });
      setStatus('Profile saved');
      if (onSaved) await onSaved(data.user);
    } catch (err) {
      const errData = err.response?.data?.error;
      if (errData?.fields) {
        setFields(errData.fields);
      } else {
        setFormError(errData?.message || 'Could not save your profile');
      }
    } finally {
      setSaving(false);
    }
  };

  const today = new Date().toISOString().slice(0, 10);

  return (
    <section className="overflow-hidden rounded-card border border-charcoal/15 bg-card">
      <div className="bg-charcoal px-6 py-5 text-white">
        <h2 className="text-lg font-semibold text-white">Profile</h2>
        <p className="mt-1 text-xs text-white/80">
          Add your details once. Only your photo, username and year of study show on your public profile.
        </p>
      </div>

      <form onSubmit={handleSubmit} className="space-y-5 p-6">
        <div className="flex flex-wrap items-center gap-4">
          <Avatar src={avatar} name={form.name || user.name} size="lg" />
          <div className="space-y-2">
            <div className="flex flex-wrap gap-2">
              <Button type="button" variant="outline" onClick={() => fileRef.current && fileRef.current.click()}>
                {avatar ? 'Change photo' : 'Add photo'}
              </Button>
              {avatar && (
                <Button type="button" variant="ghost" onClick={() => setAvatar('')}>
                  Remove photo
                </Button>
              )}
            </div>
            <p className="text-xs text-muted">
              PNG, JPG or WebP up to 2 MB. Without a photo we show your initials.
            </p>
            {fields.avatar && <p className="text-xs font-semibold text-ink">{fields.avatar}</p>}
            <input
              ref={fileRef}
              id="profile-photo"
              type="file"
              accept="image/png,image/jpeg,image/webp"
              onChange={handlePhoto}
              className="hidden"
            />
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <Input
            id="profile-name"
            name="name"
            label="Full name"
            value={form.name}
            onChange={handleChange}
            error={fields.name}
            placeholder="Alex Morgan"
          />

          <Input
            id="profile-username"
            name="username"
            label="Username"
            value={form.username}
            onChange={handleChange}
            error={fields.username}
            placeholder="alex_morgan"
          />

          <div className="space-y-1">
            <Input
              id="profile-email"
              name="email"
              type="email"
              label="Email"
              value={user.email || ''}
              readOnly
              className="cursor-not-allowed bg-charcoal/5"
            />
            <p className="text-xs text-muted">This is your sign-in email.</p>
          </div>

          <Input
            id="profile-phone"
            name="phone"
            type="tel"
            label="Phone number"
            value={form.phone}
            onChange={handleChange}
            error={fields.phone}
            placeholder="9876543210"
          />

          <Select
            id="profile-gender"
            name="gender"
            label="Gender"
            value={form.gender}
            onChange={handleChange}
            error={fields.gender}
            options={GENDER_OPTIONS}
          />

          <Input
            id="profile-dob"
            name="dateOfBirth"
            type="date"
            label="Date of birth"
            value={form.dateOfBirth}
            onChange={handleChange}
            error={fields.dateOfBirth}
            max={today}
          />

          <Select
            id="profile-year"
            name="studyYear"
            label="Year of study"
            value={form.studyYear}
            onChange={handleChange}
            error={fields.studyYear}
            options={YEAR_OPTIONS}
          />
        </div>

        {formError && <p className="text-sm font-semibold text-ink">{formError}</p>}

        <div className="flex flex-wrap items-center gap-3">
          <Button type="submit" loading={saving}>
            Save profile
          </Button>
          {status && <span className="text-xs font-semibold text-accent">{status}</span>}
        </div>
      </form>
    </section>
  );
}
