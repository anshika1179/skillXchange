function refundForCancellation({ session, payment, cancelledBy }) {
  if (!session || session.status === 'pending_payment' || !payment) {
    return {
      refundAmount: 0,
      paymentStatus: payment ? payment.status : null,
      teacherPayout: 0,
    };
  }

  const amountPaid = payment.amount || session.amountPaid || 0;

  if (cancelledBy === 'teacher') {
    return {
      refundAmount: amountPaid,
      paymentStatus: 'refunded',
      teacherPayout: 0,
    };
  }

  const refundAmount = Math.round((amountPaid * 50) / 100);
  return {
    refundAmount,
    paymentStatus: 'partially_refunded',
    teacherPayout: 0,
  };
}

module.exports = { refundForCancellation };
