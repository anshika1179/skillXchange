const { refundForCancellation } = require('../src/services/refundService');

describe('refundForCancellation', () => {
  it('refunds 50% for learner cancellation on confirmed session (1000 -> 500)', () => {
    const res = refundForCancellation({
      session: { status: 'confirmed', amountPaid: 1000 },
      payment: { amount: 1000, status: 'paid' },
      cancelledBy: 'learner',
    });
    expect(res).toEqual({
      refundAmount: 500,
      paymentStatus: 'partially_refunded',
      teacherPayout: 0,
    });
  });

  it('matches documentation worked example (15360 -> 7680)', () => {
    const res = refundForCancellation({
      session: { status: 'confirmed', amountPaid: 15360 },
      payment: { amount: 15360, status: 'paid' },
      cancelledBy: 'learner',
    });
    expect(res.refundAmount).toBe(7680);
    expect(res.paymentStatus).toBe('partially_refunded');
  });

  it('rounds once on odd paise (1001 -> 501)', () => {
    const res = refundForCancellation({
      session: { status: 'confirmed', amountPaid: 1001 },
      payment: { amount: 1001, status: 'paid' },
      cancelledBy: 'learner',
    });
    expect(res.refundAmount).toBe(501);
  });

  it('refunds 100% for teacher cancellation', () => {
    const res = refundForCancellation({
      session: { status: 'confirmed', amountPaid: 15360 },
      payment: { amount: 15360, status: 'paid' },
      cancelledBy: 'teacher',
    });
    expect(res).toEqual({
      refundAmount: 15360,
      paymentStatus: 'refunded',
      teacherPayout: 0,
    });
  });

  it('refunds 0 for pending_payment cancellation', () => {
    const res = refundForCancellation({
      session: { status: 'pending_payment', amountPaid: 0 },
      payment: null,
      cancelledBy: 'learner',
    });
    expect(res.refundAmount).toBe(0);
    expect(res.teacherPayout).toBe(0);
  });
});
