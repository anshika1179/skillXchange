import { useCallback, useEffect, useState } from 'react';
import Button from '../common/Button';
import Badge from '../common/Badge';
import api from '../../api/axios';
import { formatINR } from '../../utils/money';

export default function MyPassCard() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');

  const fetchSubscription = useCallback(async () => {
    try {
      const res = await api.get('/users/me/subscription');
      setData(res.data);
    } catch {
      setData(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchSubscription();
  }, [fetchSubscription]);

  const handleSubscribe = async () => {
    if (busy) return;
    setBusy(true);
    setError('');
    setMessage('');

    try {
      const orderRes = await api.post('/subscriptions/order');
      const order = orderRes.data;

      if (!window.Razorpay) {
        throw new Error('Razorpay checkout failed to load');
      }

      const rzp = new window.Razorpay({
        key: order.keyId || import.meta.env.VITE_RAZORPAY_KEY_ID,
        amount: order.amount,
        currency: order.currency || 'INR',
        name: 'SkillXchange',
        description: 'Monthly Learner Pass (Test Mode)',
        order_id: order.orderId,
        handler: async (response) => {
          try {
            await api.post('/subscriptions/verify', {
              orderId: response.razorpay_order_id,
              paymentId: response.razorpay_payment_id,
              signature: response.razorpay_signature,
              amount: order.amount,
              currency: order.currency || 'INR',
            });
            setMessage('Monthly pass activated!');
            await fetchSubscription();
          } catch (err) {
            setError(err.response?.data?.error?.message || 'Payment verification failed');
          } finally {
            setBusy(false);
          }
        },
        modal: {
          ondismiss: () => {
            setBusy(false);
          },
        },
      });

      rzp.on('payment.failed', (resp) => {
        setError(resp?.error?.description || 'Payment failed. Please try again.');
        setBusy(false);
      });

      rzp.open();
    } catch (err) {
      setError(err.response?.data?.error?.message || err.message || 'Could not start subscription payment');
      setBusy(false);
    }
  };

  if (loading || !data) return null;

  const active = data.subscription;

  return (
    <div className="rounded-card border border-charcoal/15 bg-offwhite p-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-base font-semibold text-charcoal">My Pass</h2>
        {active && <Badge>Active</Badge>}
      </div>

      {active ? (
        <div className="mt-2 space-y-1 text-sm text-charcoal/80">
          <p>
            Save <span className="font-semibold">{data.discountPercent}%</span> on eligible bookings
            (does not stack with rating discounts).
          </p>
          <p className="text-xs text-charcoal/70">
            Expires: {new Date(active.expiresAt).toLocaleDateString()}
          </p>
        </div>
      ) : (
        <div className="mt-2 space-y-3">
          <p className="text-sm text-charcoal/80">
            Get <span className="font-semibold">{data.discountPercent}% off</span> eligible bookings
            for one month for{' '}
            <span className="font-semibold">{formatINR(data.planPrice)}</span>. Does not stack with
            rating discounts — the higher discount applies.
          </p>
          <Button onClick={handleSubscribe} loading={busy} disabled={busy}>
            Subscribe
          </Button>
        </div>
      )}

      {message && <p className="mt-3 text-sm font-semibold text-accent">{message}</p>}
      {error && <p className="mt-3 text-sm font-semibold text-charcoal">{error}</p>}
    </div>
  );
}
