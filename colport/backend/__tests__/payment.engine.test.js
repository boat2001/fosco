const {
  computeInvoiceState,
  projectInvoiceAfterVerification,
  projectInvoiceAfterRejection
} = require('../src/services/paymentEngine');

describe('payment engine invoice math', () => {
  test('outstanding never uses pending review amount', () => {
    const invoice = computeInvoiceState({
      totalAmount: 1000,
      amountPaidVerified: 200,
      amountPendingReview: 600
    });

    expect(invoice.outstanding).toBe(800);
    expect(invoice.status).toBe('HAS_PENDING_REVIEW');
  });

  test('verification moves amount from pending to verified when under review', () => {
    const nextInvoice = projectInvoiceAfterVerification({
      invoice: {
        totalAmount: 1000,
        amountPaidVerified: 200,
        amountPendingReview: 300
      },
      amount: 300,
      wasUnderReview: true
    });

    expect(nextInvoice.amountPaidVerified).toBe(500);
    expect(nextInvoice.amountPendingReview).toBe(0);
    expect(nextInvoice.outstanding).toBe(500);
    expect(nextInvoice.status).toBe('PARTIALLY_PAID');
  });

  test('rejection removes amount from pending but does not increase verified paid', () => {
    const nextInvoice = projectInvoiceAfterRejection({
      invoice: {
        totalAmount: 1000,
        amountPaidVerified: 200,
        amountPendingReview: 300
      },
      amount: 300
    });

    expect(nextInvoice.amountPaidVerified).toBe(200);
    expect(nextInvoice.amountPendingReview).toBe(0);
    expect(nextInvoice.outstanding).toBe(800);
    expect(nextInvoice.status).toBe('PARTIALLY_PAID');
  });
});
