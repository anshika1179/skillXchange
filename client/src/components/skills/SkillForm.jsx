import { useState } from 'react';
import Input from '../common/Input';
import Select from '../common/Select';
import Button from '../common/Button';

const LEVEL_OPTIONS = [
  { value: 'beginner', label: 'Beginner' },
  { value: 'intermediate', label: 'Intermediate' },
  { value: 'advanced', label: 'Advanced' },
];

const DURATION_OPTIONS = [
  { value: 30, label: '30 minutes' },
  { value: 60, label: '60 minutes' },
  { value: 90, label: '90 minutes' },
  { value: 120, label: '120 minutes' },
];

export default function SkillForm({ initial, onSubmit, onCancel }) {
  const [form, setForm] = useState({
    name: initial?.name || '',
    category: initial?.category || '',
    description: initial?.description || '',
    level: initial?.level || 'beginner',
    priceRupees: initial ? String(Math.round(initial.basePrice / 100)) : '',
    durationMinutes: initial?.durationMinutes || 60,
  });
  const [fields, setFields] = useState({});
  const [formError, setFormError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setForm((prev) => ({
      ...prev,
      [name]: name === 'durationMinutes' ? Number(value) : value,
    }));
    setFields((prev) => ({ ...prev, [name]: '' }));
    setFormError('');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const nextFields = {};
    if (!form.name.trim()) nextFields.name = 'Skill name is required';
    if (!form.category.trim()) nextFields.category = 'Category is required';

    const rupees = Number(form.priceRupees);
    if (!Number.isFinite(rupees) || rupees < 10) {
      nextFields.priceRupees = 'Minimum price is ₹10';
    }

    if (Object.keys(nextFields).length > 0) {
      setFields(nextFields);
      return;
    }

    setSubmitting(true);
    try {
      await onSubmit({
        name: form.name.trim(),
        category: form.category.trim(),
        description: form.description.trim(),
        level: form.level,
        basePrice: Math.round(rupees * 100),
        durationMinutes: Number(form.durationMinutes),
      });
    } catch (err) {
      const errData = err.response?.data?.error;
      if (errData?.fields) {
        setFields(errData.fields);
      } else {
        setFormError(errData?.message || 'Could not save skill');
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <form
      onSubmit={handleSubmit}
      className="space-y-4 rounded-card border border-charcoal/20 bg-offwhite p-5"
    >
      <h3 className="text-base font-semibold text-charcoal">
        {initial ? 'Edit skill' : 'Add a skill'}
      </h3>

      {formError && <p className="text-sm font-semibold text-charcoal">{formError}</p>}

      <Input
        id="skill-name"
        name="name"
        label="Skill name"
        value={form.name}
        onChange={handleChange}
        error={fields.name}
        placeholder="e.g. Python basics"
      />

      <Input
        id="skill-category"
        name="category"
        label="Category"
        value={form.category}
        onChange={handleChange}
        error={fields.category}
        placeholder="e.g. Programming"
      />

      <div className="grid gap-4 sm:grid-cols-2">
        <Select
          id="skill-level"
          name="level"
          label="Level"
          value={form.level}
          onChange={handleChange}
          options={LEVEL_OPTIONS}
          error={fields.level}
        />

        <Select
          id="skill-duration"
          name="durationMinutes"
          label="Duration"
          value={form.durationMinutes}
          onChange={handleChange}
          options={DURATION_OPTIONS}
          error={fields.durationMinutes}
        />
      </div>

      <Input
        id="skill-price"
        name="priceRupees"
        type="number"
        min="10"
        step="1"
        label="Price (₹)"
        value={form.priceRupees}
        onChange={handleChange}
        error={fields.priceRupees || fields.basePrice}
        placeholder="e.g. 200"
      />

      <div className="space-y-1">
        <label htmlFor="skill-description" className="block text-sm font-semibold text-charcoal">
          Description
        </label>
        <textarea
          id="skill-description"
          name="description"
          rows={3}
          value={form.description}
          onChange={handleChange}
          className="w-full rounded-control border border-charcoal/25 bg-offwhite px-3 py-2 text-sm text-charcoal placeholder:text-charcoal/40 focus:border-accent focus:outline-none focus:ring-2 focus:ring-accent/30"
          placeholder="What will a student learn in this session?"
        />
      </div>

      <div className="flex items-center gap-3">
        <Button type="submit" loading={submitting}>
          {initial ? 'Save changes' : 'Add skill'}
        </Button>
        {onCancel && (
          <Button type="button" variant="outline" onClick={onCancel}>
            Cancel
          </Button>
        )}
      </div>
    </form>
  );
}
