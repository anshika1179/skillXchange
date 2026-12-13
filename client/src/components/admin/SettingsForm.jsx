import { useEffect, useState } from 'react';
import Input from '../common/Input';
import Button from '../common/Button';

export default function SettingsForm({ settings, onSave }) {
  const [form, setForm] = useState({
    commissionRate: settings?.commissionRate ?? 10,
    newTeacherBoostPercent: settings?.newTeacherBoostPercent ?? 20,
    discountValidDays: settings?.discountValidDays ?? 30,
    platformFeePercent: settings?.platformFeePercent ?? 100,
    discountByScore: settings?.discountByScore ?? { 5: 5, 4: 4, 3: 3, 2: 2, 1: 2 },
  });
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (settings) {
      setForm({
        commissionRate: settings.commissionRate,
        newTeacherBoostPercent: settings.newTeacherBoostPercent,
        discountValidDays: settings.discountValidDays,
        platformFeePercent: settings.platformFeePercent,
        discountByScore: { ...settings.discountByScore },
      });
    }
  }, [settings]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    setError('');
    try {
      await onSave({
        commissionRate: Number(form.commissionRate),
        newTeacherBoostPercent: Number(form.newTeacherBoostPercent),
        discountValidDays: Number(form.discountValidDays),
        platformFeePercent: Number(form.platformFeePercent),
        discountByScore: {
          1: Number(form.discountByScore[1]),
          2: Number(form.discountByScore[2]),
          3: Number(form.discountByScore[3]),
          4: Number(form.discountByScore[4]),
          5: Number(form.discountByScore[5]),
        },
      });
    } catch (err) {
      setError(err.response?.data?.error?.message || 'Could not update settings');
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4 rounded-card border border-charcoal/15 bg-offwhite p-6">
      {error && <p className="text-sm font-semibold text-charcoal">{error}</p>}

      <div className="grid gap-4 sm:grid-cols-2">
        <Input
          id="commissionRate"
          type="number"
          label={`Commission rate (%) — current: ${settings?.commissionRate}%`}
          value={form.commissionRate}
          onChange={(e) => setForm((p) => ({ ...p, commissionRate: e.target.value }))}
        />
        <Input
          id="newTeacherBoostPercent"
          type="number"
          label={`New teacher boost (%) — current: ${settings?.newTeacherBoostPercent}%`}
          value={form.newTeacherBoostPercent}
          onChange={(e) => setForm((p) => ({ ...p, newTeacherBoostPercent: e.target.value }))}
        />
        <Input
          id="discountValidDays"
          type="number"
          label={`Discount validity (days) — current: ${settings?.discountValidDays}`}
          value={form.discountValidDays}
          onChange={(e) => setForm((p) => ({ ...p, discountValidDays: e.target.value }))}
        />
        <Input
          id="platformFeePercent"
          type="number"
          label={`Platform fee share (%) — current: ${settings?.platformFeePercent}%`}
          value={form.platformFeePercent}
          onChange={(e) => setForm((p) => ({ ...p, platformFeePercent: e.target.value }))}
        />
      </div>

      <div className="space-y-2">
        <p className="text-sm font-semibold text-charcoal">Star-to-discount mapping (%)</p>
        <div className="grid grid-cols-5 gap-2">
          {[1, 2, 3, 4, 5].map((star) => (
            <Input
              key={star}
              id={`score-${star}`}
              type="number"
              label={`${star}★`}
              value={form.discountByScore[star] ?? 0}
              onChange={(e) =>
                setForm((p) => ({
                  ...p,
                  discountByScore: { ...p.discountByScore, [star]: e.target.value },
                }))
              }
            />
          ))}
        </div>
      </div>

      <Button type="submit" loading={saving}>
        Save settings
      </Button>
    </form>
  );
}
