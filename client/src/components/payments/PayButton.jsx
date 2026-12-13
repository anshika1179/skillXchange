import { useState } from 'react';
import Button from '../common/Button';
import api from '../../api/axios';

export default function PayButton({ sessionId, onSuccess, onError, label = 'Pay now' }) {
  const [loading, setLoading] = useState(false);

  const handlePay = async () => {
    if (loading) return;
    setLoading(true);
    if (onError) onError('');

    try {
      const { data } = await api.post('/payments/order', { sessionId });

      if (!window.Razorpay) {
        throw new Error('Razorpay checkout failed to load');
      }

      const rzp = new window.Razorpay({
        key: data.keyId || import.meta.env.VITE_RAZORPAY_KEY_ID,
        amount: data.amount,
        currency: data.currency || 'INR',
        name: 'SkillXchange',
        description: 'Peer skill session',
        order_id: data.orderId,
        handler: async (response) => {
          try {
            const verifyRes = await api.post('/payments/verify', {
              orderId: response.razorpay_order_id,
              paymentId: response.razorpay_payment_id,
              signature: response.razorpay_signature,
            });
            if (onSuccess) onSuccess(verifyRes.data);
          } catch (err) {
            if (onError) {
              onError(err.response?.data?.error?.message || 'Payment verification failed');
            }
          } finally {
            setLoading(false);
          }
        },
        modal: {
          ondismiss: () => {
            setLoading(false);
          },
        },
      });

      rzp.open();
    } catch (err) {
      if (onError) {
        onError(err.response?.data?.error?.message || err.message || 'Could not start payment');
      }
      setLoading(false);
    }
  };

  return (
    <Button onClick={handlePay} loading={loading} disabled={loading} className="w-full">
      {label}
    </Button>
  );
}
