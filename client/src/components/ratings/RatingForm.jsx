import { useState } from 'react';
import StarInput from './StarInput';
import Button from '../common/Button';
import api from '../../api/axios';

export default function RatingForm({ sessionId, onSubmitted }) {
  const [score, setScore] = useState(5);
  const [comment, setComment] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    setError('');
    try {
      const { data } = await api.post(`/sessions/${sessionId}/rating`, {
        score,
        comment: comment.trim(),
      });
      if (onSubmitted) onSubmitted(data);
    } catch (err) {
      setError(err.response?.data?.error?.message || 'Could not submit rating');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4 rounded-card border border-charcoal/20 p-4">
      <h2 className="text-base font-semibold text-charcoal">Rate this session</h2>

      <StarInput value={score} onChange={setScore} />

      <div className="space-y-1">
        <textarea
          rows={3}
          maxLength={500}
          value={comment}
          onChange={(e) => setComment(e.target.value)}
          placeholder="Optional feedback for your teacher"
          className="w-full rounded-control border border-charcoal/25 bg-offwhite px-3 py-2 text-sm text-charcoal placeholder:text-charcoal/40 focus:border-accent focus:outline-none focus:ring-2 focus:ring-accent/30"
        />
        <p className="text-right text-xs text-charcoal/60">{comment.length}/500</p>
      </div>

      {error && <p className="text-xs font-semibold text-charcoal">{error}</p>}

      <div className="flex items-center justify-between gap-3">
        <p className="text-xs text-charcoal/70">One rating per session. Earns a 2–5% discount.</p>
        <Button type="submit" loading={submitting}>
          Submit rating
        </Button>
      </div>
    </form>
  );
}
