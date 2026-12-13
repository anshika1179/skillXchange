import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import PageShell from '../components/layout/PageShell';
import Spinner from '../components/common/Spinner';
import SlotPicker from '../components/sessions/SlotPicker';
import BookingPanel from '../components/sessions/BookingPanel';
import PriceBreakdown from '../components/payments/PriceBreakdown';
import PayButton from '../components/payments/PayButton';
import api from '../api/axios';

export default function BookSession() {
  const { skillId } = useParams();
  const [skillData, setSkillData] = useState(null);
  const [selectedDate, setSelectedDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [slots, setSlots] = useState([]);
  const [selectedSlot, setSelectedSlot] = useState(null);
  const [loading, setLoading] = useState(true);
  const [booking, setBooking] = useState(false);
  const [error, setError] = useState('');
  const [createdSession, setCreatedSession] = useState(null);

  useEffect(() => {
    let active = true;
    api
      .get(`/skills/${skillId}`)
      .then((res) => {
        if (active) setSkillData(res.data);
      })
      .catch((err) => {
        if (active) setError(err.response?.data?.error?.message || 'Skill not found');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [skillId]);

  useEffect(() => {
    if (!skillData) return;
    let active = true;
    setSelectedSlot(null);
    api
      .get(`/skills/${skillId}/slots`, { params: { date: selectedDate } })
      .then((res) => {
        if (active) setSlots(res.data.slots || []);
      })
      .catch(() => {
        if (active) setSlots([]);
      });
    return () => {
      active = false;
    };
  }, [skillId, selectedDate, skillData]);

  const handleConfirm = async () => {
    if (!selectedSlot) return;
    setBooking(true);
    setError('');
    try {
      const { data } = await api.post('/sessions', {
        skillId,
        scheduledAt: selectedSlot.startAt,
      });
      setCreatedSession(data.session);
    } catch (err) {
      setError(err.response?.data?.error?.message || 'Could not create booking');
    } finally {
      setBooking(false);
    }
  };

  return (
    <PageShell>
      {loading ? (
        <div className="flex justify-center py-12">
          <Spinner />
        </div>
      ) : !skillData ? (
        <p className="text-sm font-semibold text-charcoal">{error || 'Skill not found'}</p>
      ) : createdSession ? (
        <div className="mx-auto max-w-lg space-y-4 rounded-card border border-charcoal/20 bg-offwhite p-6">
          <h1 className="text-xl font-semibold text-charcoal">Complete your payment</h1>
          <p className="text-sm text-charcoal/80">
            Your slot is held in <span className="font-semibold">pending_payment</span>.
          </p>
          <PriceBreakdown
            basePrice={createdSession.basePrice}
            boostAmount={createdSession.boostApplied || 0}
            discountAmount={createdSession.discountApplied || 0}
          />
          {error && <p className="text-sm font-semibold text-charcoal">{error}</p>}
          <PayButton
            sessionId={createdSession._id}
            onError={setError}
            onSuccess={() => {
              window.location.assign(`/sessions`);
            }}
          />
          <Link
            to="/sessions"
            className="inline-block text-xs font-semibold text-charcoal underline"
          >
            View my sessions
          </Link>
        </div>
      ) : (
        <div className="grid gap-8 lg:grid-cols-3">
          <div className="space-y-6 lg:col-span-2">
            <div>
              <h1 className="text-2xl font-semibold text-charcoal">Book {skillData.skill.name}</h1>
              <p className="mt-1 text-sm text-charcoal/70">with {skillData.teacher.name}</p>
            </div>

            <SlotPicker
              selectedDate={selectedDate}
              onDateChange={setSelectedDate}
              slots={slots}
              selectedSlot={selectedSlot}
              onSelectSlot={setSelectedSlot}
            />
          </div>

          <BookingPanel
            skill={skillData.skill}
            teacher={skillData.teacher}
            price={skillData.price}
            selectedSlot={selectedSlot}
            onConfirm={handleConfirm}
            loading={booking}
            error={error}
          />
        </div>
      )}
    </PageShell>
  );
}
