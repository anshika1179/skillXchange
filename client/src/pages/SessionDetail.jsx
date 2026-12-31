import { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import PageShell from '../components/layout/PageShell';
import Badge from '../components/common/Badge';
import Button from '../components/common/Button';
import Spinner from '../components/common/Spinner';
import PayButton from '../components/payments/PayButton';
import RatingForm from '../components/ratings/RatingForm';
import SlotPicker from '../components/sessions/SlotPicker';
import VideoCallRoom from '../components/sessions/VideoCallRoom';
import api from '../api/axios';
import useAuth from '../hooks/useAuth';
import { formatDateTime, formatDuration } from '../utils/format';
import { formatINR } from '../utils/money';

export default function SessionDetail() {
  const { id } = useParams();
  const { user } = useAuth();

  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [confirmingCancel, setConfirmingCancel] = useState(false);
  const [cancelling, setCancelling] = useState(false);
  const [markingAttended, setMarkingAttended] = useState(false);
  const [ratingResult, setRatingResult] = useState(null);
  const [reschedulingOpen, setReschedulingOpen] = useState(false);
  const [selectedDate, setSelectedDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [slots, setSlots] = useState([]);
  const [slotsLoading, setSlotsLoading] = useState(false);
  const [selectedSlot, setSelectedSlot] = useState(null);
  const [rescheduling, setRescheduling] = useState(false);
  const [rescheduleMessage, setRescheduleMessage] = useState('');
  const [videoStatus, setVideoStatus] = useState(null);

  const loadSession = async () => {
    try {
      const res = await api.get(`/sessions/${id}`);
      setData(res.data);
      try {
        const vs = await api.get(`/sessions/${id}/video/status`);
        setVideoStatus(vs.data);
      } catch {
        setVideoStatus(null);
      }
    } catch (err) {
      setError(err.response?.data?.error?.message || 'Session not found');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadSession();
  }, [id]);

  useEffect(() => {
    if (data?.session?.status !== 'confirmed') return undefined;
    let active = true;
    const timer = setInterval(async () => {
      try {
        const vs = await api.get(`/sessions/${id}/video/status`);
        if (active) setVideoStatus(vs.data);
      } catch {
        // ignore transient polling errors
      }
    }, 15000);
    return () => {
      active = false;
      clearInterval(timer);
    };
  }, [id, data?.session?.status]);

  useEffect(() => {
    if (!reschedulingOpen || !data?.session) return;
    const skillId = data.session.skill?._id || data.session.skill;
    if (!skillId) return;
    let active = true;
    setSlotsLoading(true);
    setSelectedSlot(null);
    api
      .get(`/skills/${skillId}/slots`, {
        params: { date: selectedDate, excludeSession: data.session._id },
      })
      .then((res) => {
        if (active) setSlots(res.data.slots || []);
      })
      .catch(() => {
        if (active) setSlots([]);
      })
      .finally(() => {
        if (active) setSlotsLoading(false);
      });
    return () => {
      active = false;
    };
  }, [reschedulingOpen, selectedDate, data?.session?._id]);

  const handleReschedule = async () => {
    if (!selectedSlot) return;
    setRescheduling(true);
    setError('');
    setRescheduleMessage('');
    try {
      await api.post(`/sessions/${id}/reschedule`, {
        scheduledAt: selectedSlot.startAt,
      });
      setReschedulingOpen(false);
      setSelectedSlot(null);
      await loadSession();
      setRescheduleMessage('Session time updated.');
    } catch (err) {
      setError(err.response?.data?.error?.message || 'Could not reschedule session');
    } finally {
      setRescheduling(false);
    }
  };

  const handleCancel = async () => {
    setCancelling(true);
    setError('');
    try {
      await api.post(`/sessions/${id}/cancel`);
      setConfirmingCancel(false);
      await loadSession();
    } catch (err) {
      setError(err.response?.data?.error?.message || 'Could not cancel session');
    } finally {
      setCancelling(false);
    }
  };

  const handleMarkAttended = async () => {
    setMarkingAttended(true);
    setError('');
    try {
      await api.post(`/sessions/${id}/attendance`);
      await loadSession();
    } catch (err) {
      setError(err.response?.data?.error?.message || 'Could not mark attendance');
    } finally {
      setMarkingAttended(false);
    }
  };

  if (loading) {
    return (
      <PageShell>
        <div className="flex justify-center py-12">
          <Spinner />
        </div>
      </PageShell>
    );
  }

  if (!data) {
    return (
      <PageShell>
        <p className="text-sm font-semibold text-charcoal">{error || 'Session not found'}</p>
      </PageShell>
    );
  }

  const { session, teacher, learner, skill, payment } = data;
  const isTeacher = user?.id === teacher?.id;
  const otherPerson = isTeacher ? learner : teacher;
  const canCancel = session.status === 'pending_payment' || session.status === 'confirmed';

  return (
    <PageShell>
      <div className="mx-auto max-w-2xl space-y-6 rounded-card border border-charcoal/15 bg-offwhite p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="text-xl font-semibold text-charcoal">{skill?.name || 'Skill session'}</h1>
            <p className="text-sm text-charcoal/70">with {otherPerson?.name}</p>
          </div>
          <Badge variant={session.status === 'confirmed' ? 'accent' : 'muted'}>
            {session.status}
          </Badge>
        </div>

        <div className="space-y-1 text-sm text-charcoal/80">
          <p>Scheduled: {formatDateTime(session.scheduledAt)}</p>
          <p>Duration: {formatDuration(session.durationMinutes)}</p>
          <p>Amount paid: {formatINR(session.amountPaid)}</p>
          {session.refundAmount > 0 && (
            <p className="font-semibold text-charcoal">
              Refunded {formatINR(session.refundAmount)}
            </p>
          )}
        </div>

        {isTeacher && payment && payment.status === 'paid' && (
          <div className="space-y-1 rounded-card border border-charcoal/15 p-4 text-sm text-charcoal/80">
            <p className="font-semibold text-charcoal">Earnings breakdown</p>
            <p>Amount paid: {formatINR(payment.amount)}</p>
            <p>
              Platform commission ({payment.commissionRate}%): {formatINR(payment.commissionAmount)}
            </p>
            <p className="font-semibold text-charcoal">
              Your payout: {formatINR(payment.teacherPayout)}
            </p>
          </div>
        )}

        {error && <p className="text-sm font-semibold text-charcoal">{error}</p>}
        {rescheduleMessage && (
          <p className="text-sm font-semibold text-accent">{rescheduleMessage}</p>
        )}

        <VideoCallRoom
          sessionId={session._id}
          canJoin={Boolean(videoStatus?.canJoin)}
          endsAt={videoStatus?.endsAt}
        />

        {session.status === 'confirmed' && (() => {
          const now = Date.now();
          const startMs = new Date(session.scheduledAt).getTime();
          const endMs = startMs + Number(session.durationMinutes || 60) * 60 * 1000;
          const isLive = now >= startMs && now < endMs;
          const isStartingSoon = now < startMs && startMs - now <= 15 * 60 * 1000;
          return (
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-card border border-emerald-200 bg-emerald-50 p-4">
              <div className="text-sm text-emerald-900">
                <p className="font-semibold">
                  {isLive
                    ? 'Session is live now'
                    : isStartingSoon
                    ? 'Session starting soon'
                    : 'Video call ready (payment verified)'}
                </p>
                <p className="text-xs text-emerald-800">
                  Camera, microphone, and screen sharing are available in the live room.
                </p>
              </div>
              <Button
                to={`/trial-call?sessionId=${session._id}`}
                className="bg-emerald-600 text-white hover:bg-emerald-500"
              >
                Join Video Call
              </Button>
            </div>
          );
        })()}

        {session.status === 'pending_payment' && !isTeacher && (
          <PayButton
            sessionId={session._id}
            onError={setError}
            onSuccess={() => loadSession()}
          />
        )}

        {session.status === 'confirmed' && !isTeacher && !session.learnerAttended && (
          <Button onClick={handleMarkAttended} loading={markingAttended}>
            Mark attended
          </Button>
        )}

        {session.status === 'completed' && !isTeacher && session.learnerAttended && !ratingResult && (
          <RatingForm sessionId={session._id} onSubmitted={(res) => setRatingResult(res)} />
        )}

        {ratingResult && (
          <div className="rounded-card border border-accent/30 bg-offwhite p-4 text-sm text-charcoal">
            <p className="font-semibold">Thank you for rating!</p>
            {ratingResult.discount && (
              <p className="mt-1 text-xs font-semibold text-accent">
                You earned a {ratingResult.discount.percent}% discount for your next booking.
              </p>
            )}
          </div>
        )}

        {canCancel && (
          <div className="space-y-4 border-t border-charcoal/15 pt-4">
            {!confirmingCancel ? (
              <div className="flex flex-wrap gap-2">
                {!isTeacher && session.status === 'confirmed' && (
                  <Button
                    variant="outline"
                    onClick={() => {
                      setReschedulingOpen((v) => !v);
                      setError('');
                      setRescheduleMessage('');
                    }}
                  >
                    Change time
                  </Button>
                )}
                <Button variant="outline" onClick={() => setConfirmingCancel(true)}>
                  Cancel session
                </Button>
              </div>
            ) : (
              <div className="space-y-3 rounded-card border border-charcoal/20 p-4">
                <p className="text-sm text-charcoal">
                  {session.status === 'confirmed'
                    ? isTeacher
                      ? 'Cancelling as the teacher will refund the learner in full (100%).'
                      : 'Cancelling a confirmed session refunds 50% of the amount paid.'
                    : 'Cancelling a pending_payment session is free with no charge.'}
                </p>
                <div className="flex gap-2">
                  <Button onClick={handleCancel} loading={cancelling}>
                    Confirm cancellation
                  </Button>
                  <Button variant="outline" onClick={() => setConfirmingCancel(false)}>
                    Keep session
                  </Button>
                </div>
              </div>
            )}

            {reschedulingOpen && !isTeacher && session.status === 'confirmed' && (
              <div className="space-y-4 rounded-card border border-charcoal/20 p-4">
                {slotsLoading ? (
                  <div className="flex justify-center py-4">
                    <Spinner />
                  </div>
                ) : (
                  <SlotPicker
                    selectedDate={selectedDate}
                    onDateChange={setSelectedDate}
                    slots={slots}
                    selectedSlot={selectedSlot}
                    onSelectSlot={setSelectedSlot}
                  />
                )}
                <div className="flex gap-2">
                  <Button
                    onClick={handleReschedule}
                    disabled={!selectedSlot}
                    loading={rescheduling}
                  >
                    Save new time
                  </Button>
                  <Button
                    variant="outline"
                    onClick={() => {
                      setReschedulingOpen(false);
                      setSelectedSlot(null);
                    }}
                  >
                    Close
                  </Button>
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </PageShell>
  );
}
