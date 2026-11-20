import { Helmet } from 'react-helmet';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import {
  PiArrowLeft,
  PiBank,
  PiCardholder,
  PiCheckCircle,
  PiDeviceMobile,
  PiEye,
  PiSpinnerGap
} from 'react-icons/pi';
import EmptyState from '../../components/ui/EmptyState';
import Skeleton from '../../components/ui/Skeleton';
import { api, safeRequest } from '../../lib/api';
import './PayFees.css';

const VERIFIED_STATUSES = ['AUTO_VERIFIED', 'MANUAL_VERIFIED'];
const FAILED_STATUSES = ['FAILED', 'REJECTED'];
const CALLBACK_MAX_WAIT_MS = 90000;
const POLL_INTERVAL_MS = 3000;
const PAYSTACK_INLINE_SCRIPT = 'https://js.paystack.co/v1/inline.js';
const PAYSTACK_TOTAL_CHARGE_RATE = 0.0195;
const PAYSTACK_STUDENT_CHARGE_RATE = 0.0095;
const PAYSTACK_PLATFORM_CHARGE_RATE = 0.01;

let paystackInlinePromise = null;

const wait = (ms) =>
  new Promise((resolve) => {
    setTimeout(resolve, ms);
  });

const loadPaystackInline = () => {
  if (typeof window === 'undefined') {
    return Promise.reject(new Error('Browser environment required for Paystack inline checkout.'));
  }

  if (window.PaystackPop?.setup) {
    return Promise.resolve(window.PaystackPop);
  }

  if (paystackInlinePromise) {
    return paystackInlinePromise;
  }

  paystackInlinePromise = new Promise((resolve, reject) => {
    const existingScript = document.querySelector(`script[src="${PAYSTACK_INLINE_SCRIPT}"]`);

    const handleLoad = () => {
      if (window.PaystackPop?.setup) {
        resolve(window.PaystackPop);
      } else {
        paystackInlinePromise = null;
        reject(new Error('Paystack inline checkout failed to initialize.'));
      }
    };

    const handleError = () => {
      paystackInlinePromise = null;
      reject(new Error('Unable to load Paystack inline checkout script.'));
    };

    if (existingScript) {
      const existingStatus = existingScript.getAttribute('data-paystack-status');
      if (existingStatus === 'loaded') {
        handleLoad();
        return;
      }
      if (existingStatus === 'error') {
        handleError();
        return;
      }
      existingScript.addEventListener('load', handleLoad, { once: true });
      existingScript.addEventListener('error', handleError, { once: true });
      return;
    }

    const script = document.createElement('script');
    script.src = PAYSTACK_INLINE_SCRIPT;
    script.async = true;
    script.onload = () => {
      script.setAttribute('data-paystack-status', 'loaded');
      handleLoad();
    };
    script.onerror = () => {
      script.setAttribute('data-paystack-status', 'error');
      handleError();
    };
    script.setAttribute('data-paystack-status', 'loading');
    document.body.appendChild(script);
  });

  return paystackInlinePromise;
};

const formatCurrency = (value) =>
  `GHS ${Number(value || 0).toLocaleString(undefined, {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2
  })}`;
const roundMoney = (value) => Math.round(Number(value || 0) * 100) / 100;

const buildCheckoutBreakdown = (amount) => {
  const baseAmount = Number(amount || 0);
  const studentCharge = roundMoney(baseAmount * PAYSTACK_STUDENT_CHARGE_RATE);
  const platformCharge = roundMoney(baseAmount * PAYSTACK_PLATFORM_CHARGE_RATE);
  const totalCharge = roundMoney(baseAmount * PAYSTACK_TOTAL_CHARGE_RATE);
  const checkoutTotal = roundMoney(baseAmount + studentCharge);

  return {
    baseAmount,
    studentCharge,
    platformCharge,
    totalCharge,
    checkoutTotal,
    studentChargeRate: PAYSTACK_STUDENT_CHARGE_RATE,
    platformChargeRate: PAYSTACK_PLATFORM_CHARGE_RATE,
    totalChargeRate: PAYSTACK_TOTAL_CHARGE_RATE
  };
};

const normalizeCheckoutMethod = (method) => {
  const normalized = String(method || '').trim().toLowerCase();
  if (normalized === 'card') return 'card';
  if (normalized === 'bank_transfer' || normalized === 'bank') return 'bank_transfer';
  if (normalized === 'momo' || normalized === 'mobile_money') return 'momo';
  return 'momo';
};

const resolveChannelLockForMethod = (method) => {
  const normalized = normalizeCheckoutMethod(method);
  if (normalized === 'card') return ['card'];
  if (normalized === 'bank_transfer') return ['bank_transfer'];
  return ['mobile_money'];
};

export default function PayFees() {
  const navigate = useNavigate();
  const location = useLocation();
  const [searchParams] = useSearchParams();

  const isHistoryRoute = location.pathname === '/payments/history';
  const payFeesRoute = location.pathname === '/fees/pay' ? '/fees/pay' : '/payments';

  const paymentStatusFromQuery = String(searchParams.get('payment_status') || '').toLowerCase();
  const paymentReasonFromQuery = String(searchParams.get('reason') || '').trim();
  const paymentReferenceFromQuery =
    searchParams.get('reference') || searchParams.get('trxref') || '';

  const shouldAutoVerifyReference = Boolean(paymentReferenceFromQuery && !paymentStatusFromQuery);

  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState('');
  const [invoice, setInvoice] = useState(null);
  const [channels, setChannels] = useState([]);

  const [amount, setAmount] = useState('0');
  const [method, setMethod] = useState('momo');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isPaystackReady, setIsPaystackReady] = useState(
    typeof window !== 'undefined' && Boolean(window.PaystackPop?.setup)
  );

  const [selectedChannelId, setSelectedChannelId] = useState('');
  const [proofReference, setProofReference] = useState('');
  const [proofDate, setProofDate] = useState('');
  const [proofFile, setProofFile] = useState(null);
  const [proofNote, setProofNote] = useState('');
  const [proofStatus, setProofStatus] = useState('idle');

  const [callbackState, setCallbackState] = useState('idle');
  const gatewayHandledRef = useRef(false);

  const manualChannels = useMemo(
    () => channels.filter((channel) => channel.type === 'BANK_TELLER'),
    [channels]
  );

  const selectedChannel = useMemo(
    () => manualChannels.find((item) => item.id === selectedChannelId) || null,
    [manualChannels, selectedChannelId]
  );

  const redirectToPayFeesWithStatus = useCallback(
    ({ status, reference, reason, replace = true }) => {
      const params = new URLSearchParams();
      if (status) params.set('payment_status', String(status));
      if (reference) params.set('reference', String(reference));
      if (reason) params.set('reason', String(reason));
      navigate(`${payFeesRoute}${params.toString() ? `?${params.toString()}` : ''}`, { replace });
    },
    [navigate, payFeesRoute]
  );

  const loadInvoice = useCallback(async () => {
    setIsLoading(true);
    setError('');

    const { data, error: loadError } = await safeRequest(() => api.get('/payments/invoice/current'));

    if (!data) {
      setInvoice(null);
      setChannels([]);
      setError(loadError || 'Unable to load payment details.');
      setIsLoading(false);
      return;
    }

    const nextInvoice = data.invoice || null;
    const nextChannels = Array.isArray(data.channels) ? data.channels : [];

    setInvoice(nextInvoice);
    setChannels(nextChannels);

    const outstanding = Number(nextInvoice?.outstanding || 0);
    setAmount(String(outstanding > 0 ? outstanding : 0));

    const firstManual = nextChannels.find((item) => item.type === 'BANK_TELLER');
    setSelectedChannelId((prev) => prev || firstManual?.id || '');

    setIsLoading(false);
  }, []);

  useEffect(() => {
    loadInvoice();
  }, [loadInvoice]);

  useEffect(() => {
    if (!isHistoryRoute) return;
    navigate('/fees#fees-history', { replace: true });
  }, [isHistoryRoute, navigate]);

  useEffect(() => {
    if (isHistoryRoute) return undefined;

    let mounted = true;
    loadPaystackInline()
      .then(() => {
        if (mounted) setIsPaystackReady(true);
      })
      .catch(() => {
        if (mounted) setIsPaystackReady(false);
      });

    return () => {
      mounted = false;
    };
  }, [isHistoryRoute]);

  const resolveAttemptOutcome = useCallback(
    async ({ reference, timeoutStatus = 'pending', timeoutReason, isCancelled }) => {
      if (!reference) return false;

      const cancellationCheck = typeof isCancelled === 'function' ? isCancelled : () => false;
      const startedAt = Date.now();
      setCallbackState('verifying');

      while (Date.now() - startedAt < CALLBACK_MAX_WAIT_MS) {
        if (cancellationCheck()) return false;

        const { data } = await safeRequest(() =>
          api.get(`/payments/reference/${encodeURIComponent(reference)}`)
        );

        const attemptStatus = String(data?.attempt?.status || '').toUpperCase();

        if (VERIFIED_STATUSES.includes(attemptStatus)) {
          setCallbackState('success');
          await loadInvoice();
          redirectToPayFeesWithStatus({
            status: 'success',
            reference,
            reason: 'Payment verified successfully.'
          });
          return true;
        }

        if (FAILED_STATUSES.includes(attemptStatus) || attemptStatus === 'CANCELLED') {
          const failureReason =
            data?.attempt?.reviewReason ||
            (attemptStatus === 'CANCELLED'
              ? 'Payment was cancelled before completion.'
              : 'Payment failed or was not completed.');

          setCallbackState(attemptStatus === 'CANCELLED' ? 'cancelled' : 'failed');
          await loadInvoice();
          redirectToPayFeesWithStatus({
            status: attemptStatus === 'CANCELLED' ? 'cancelled' : 'failed',
            reference,
            reason: failureReason
          });
          return true;
        }

        await wait(POLL_INTERVAL_MS);
      }

      if (cancellationCheck()) return false;

      setCallbackState('pending');
      redirectToPayFeesWithStatus({
        status: timeoutStatus,
        reference,
        reason: timeoutReason || 'Payment is still processing. Please check again shortly.'
      });
      return false;
    },
    [loadInvoice, redirectToPayFeesWithStatus]
  );

  useEffect(() => {
    if (!shouldAutoVerifyReference) {
      setCallbackState('idle');
      return undefined;
    }

    let cancelled = false;
    resolveAttemptOutcome({
      reference: paymentReferenceFromQuery,
      timeoutStatus: 'pending',
      timeoutReason: 'Payment is still being processed. Please check again shortly.',
      isCancelled: () => cancelled
    });

    return () => {
      cancelled = true;
    };
  }, [paymentReferenceFromQuery, resolveAttemptOutcome, shouldAutoVerifyReference]);

  const instantAmount = Number(amount || 0);
  const outstanding = Number(invoice?.outstanding || 0);
  const localChargeBreakdown = useMemo(() => buildCheckoutBreakdown(instantAmount), [instantAmount]);

  const cancelGatewayAttempt = useCallback(
    async ({ reference, reason }) => {
      if (!reference) return reason || 'Payment was cancelled before completion.';

      const { data, error: cancelError } = await safeRequest(() =>
        api.post(`/payments/cancel/${encodeURIComponent(reference)}`, {
          reason: reason || 'Payment cancelled by student from checkout.'
        }),
        {
          surfaceError: false
        }
      );

      if (cancelError) {
        return reason || 'Payment was cancelled before completion.';
      }

      await loadInvoice();
      return data?.reason || data?.attempt?.reviewReason || reason || 'Payment was cancelled before completion.';
    },
    [loadInvoice]
  );

  const startPaystack = async (overrideAmount, overrideMethod) => {
    if (!invoice?.id) return;

    const amountToPay = Number(overrideAmount ?? amount ?? 0);
    const selectedMethod = normalizeCheckoutMethod(overrideMethod ?? method);
    if (amountToPay <= 0) return;

    setIsSubmitting(true);
    setError('');
    setAmount(String(amountToPay));

    const { data, error: submitError } = await safeRequest(() =>
      api.post('/payments/initiate-paystack', {
        invoiceId: invoice.id,
        amount: amountToPay,
        method: selectedMethod
      }),
      {
        errorTitle: 'Unable to start secure checkout',
        reportPath: '/help',
        allowRetry: true
      }
    );

    if (submitError) {
      setError(submitError);
      setIsSubmitting(false);
      return;
    }

    const reference = data?.reference || data?.data?.reference;
    const paystackPublicKey = data?.paystackPublicKey || import.meta.env.VITE_PAYSTACK_PUBLIC_KEY;
    const accessCode = data?.access_code || data?.data?.access_code;
    const authorizationUrl = data?.authorization_url || data?.data?.authorization_url;
    const chargeBreakdown = data?.chargeBreakdown || buildCheckoutBreakdown(amountToPay);
    const channelLock =
      Array.isArray(data?.channelLock) && data.channelLock.length > 0
        ? data.channelLock
        : resolveChannelLockForMethod(selectedMethod);
    const checkoutTotal = Number(chargeBreakdown?.checkoutTotal || 0);
    const gatewayAmountKobo =
      Number(data?.amount) > 0 ? Number(data.amount) : Math.round(checkoutTotal * 100);
    const redirectToHostedCheckout = () => {
      if (!authorizationUrl || typeof window === 'undefined') return false;
      try {
        window.location.assign(authorizationUrl);
        return true;
      } catch {
        return false;
      }
    };

    if (!reference) {
      setError('Unable to start payment. Missing payment reference.');
      setIsSubmitting(false);
      return;
    }

    if (!paystackPublicKey) {
      if (redirectToHostedCheckout()) return;
      setError('Paystack public key is not configured. Please contact support.');
      setIsSubmitting(false);
      return;
    }

    let paystackPop;
    try {
      paystackPop = await loadPaystackInline();
      setIsPaystackReady(true);
    } catch (inlineError) {
      if (redirectToHostedCheckout()) return;
      setError(inlineError?.message || 'Unable to load secure checkout. Please try again.');
      setIsSubmitting(false);
      return;
    }

    if (!paystackPop?.setup) {
      if (redirectToHostedCheckout()) return;
      setError('Secure checkout is unavailable right now. Please try again.');
      setIsSubmitting(false);
      return;
    }

    let studentEmail = '';
    try {
      const rawUser = localStorage.getItem('howfar_user');
      const user = rawUser ? JSON.parse(rawUser) : null;
      studentEmail = user?.email || '';
    } catch {
      studentEmail = '';
    }
    const resolvedCheckoutEmail =
      studentEmail ||
      data?.email ||
      data?.studentEmail ||
      data?.customer?.email ||
      '';
    const hasAccessCode = Boolean(accessCode);

    if (!hasAccessCode && !resolvedCheckoutEmail) {
      if (redirectToHostedCheckout()) return;
      setError('Student email is required to open secure checkout.');
      setIsSubmitting(false);
      return;
    }

    gatewayHandledRef.current = false;

    try {
      const popupConfig = {
        key: paystackPublicKey,
        currency: data?.currency || 'GHS',
        channels: channelLock,
        callback: async (gatewayResponse) => {
          if (gatewayHandledRef.current) return;
          gatewayHandledRef.current = true;
          setIsSubmitting(false);

          const callbackReference = gatewayResponse?.reference || reference;
          await resolveAttemptOutcome({
            reference: callbackReference,
            timeoutStatus: 'pending',
            timeoutReason: 'Payment submitted and awaiting final verification.'
          });
        },
        onClose: async () => {
          if (gatewayHandledRef.current) return;
          gatewayHandledRef.current = true;

          const defaultReason = 'Payment was cancelled before completion.';
          const cancelReason = await cancelGatewayAttempt({ reference, reason: defaultReason });

          setIsSubmitting(false);
          setCallbackState('cancelled');
          redirectToPayFeesWithStatus({
            status: 'cancelled',
            reference,
            reason: cancelReason || defaultReason
          });
        }
      };

      if (hasAccessCode) {
        popupConfig.access_code = accessCode;
      } else {
        popupConfig.ref = reference;
        popupConfig.amount = gatewayAmountKobo;
        popupConfig.email = resolvedCheckoutEmail;
      }

      const popup = paystackPop.setup(popupConfig);

      popup.openIframe();
    } catch (popupError) {
      if (redirectToHostedCheckout()) return;
      setError(popupError?.message || 'Unable to open secure checkout. Please try again.');
      setIsSubmitting(false);
    }
  };

  const submitManualProof = async (event) => {
    event.preventDefault();
    if (!invoice?.id || !selectedChannelId) return;

    setIsSubmitting(true);
    setError('');

    const payload = {
      invoiceId: invoice.id,
      channelId: selectedChannelId,
      amount: Number(amount || 0),
      reference: proofReference,
      paidAt: proofDate,
      notes: proofNote,
      fileUrl: proofFile?.name || null,
      bankName: selectedChannel?.bankName || selectedChannel?.label || ''
    };

    const { error: submitError } = await safeRequest(() => api.post('/payments/submit-proof', payload), {
      successMessage: 'Payment proof submitted. Accounts will review it shortly.',
      errorTitle: 'Manual payment submission failed',
      reportPath: '/help',
      allowRetry: true
    });

    if (submitError) {
      setError(submitError);
      setIsSubmitting(false);
      return;
    }

    setProofStatus('submitted');
    setIsSubmitting(false);
    await loadInvoice();
  };

  const renderPaymentStatusNotice = () => {
    if (!paymentStatusFromQuery || isHistoryRoute) return null;

    let title = 'Payment update';
    let tone = 'info';
    let defaultReason = 'Payment update received.';

    if (paymentStatusFromQuery === 'success') {
      title = 'Payment successful';
      tone = 'success';
      defaultReason = 'Your payment has been verified and posted to your fees.';
    } else if (paymentStatusFromQuery === 'failed') {
      title = 'Payment failed';
      tone = 'error';
      defaultReason = 'Payment was not completed.';
    } else if (paymentStatusFromQuery === 'cancelled') {
      title = 'Payment cancelled';
      tone = 'warning';
      defaultReason = 'You closed checkout before payment completion.';
    } else if (paymentStatusFromQuery === 'pending') {
      title = 'Payment pending verification';
      tone = 'warning';
      defaultReason = 'Payment is still being confirmed.';
    }

    return (
      <section className={`payfees-status-notice ${tone}`}>
        <h2>{title}</h2>
        <p>{paymentReasonFromQuery || defaultReason}</p>
        {paymentReferenceFromQuery ? <small>Reference: {paymentReferenceFromQuery}</small> : null}
        <div className="payfees-status-actions">
          <button type="button" className="btn btn-primary" onClick={() => navigate('/fees')}>
            Back to Howfar
          </button>
        </div>
      </section>
    );
  };

  const renderProcessingState = () => {
    if (callbackState === 'idle' || callbackState === 'success') return null;

    if (callbackState === 'verifying') {
      return (
        <section className="payfees-state-card">
          <h2>Confirming your payment</h2>
          <p>Please wait while we verify and post your payment to your fee balance.</p>
          <p className="state-subtext">You will be returned to Pay Fees automatically.</p>
          <span className="state-spinner" aria-hidden="true"><PiSpinnerGap /></span>
        </section>
      );
    }

    if (callbackState === 'cancelled') {
      return (
        <section className="payfees-state-card pending">
          <h2>Payment cancelled</h2>
          <p>Returning you to Pay Fees with cancellation details...</p>
        </section>
      );
    }

    if (callbackState === 'failed') {
      return (
        <section className="payfees-state-card pending">
          <h2>Payment not completed</h2>
          <p>Returning you to Pay Fees with failure details...</p>
        </section>
      );
    }

    return (
      <section className="payfees-state-card pending">
        <h2>Still processing</h2>
        <p>Returning you to Pay Fees. You can continue and check status there.</p>
      </section>
    );
  };

  const renderBalanceBanner = () => (
    <section className="payfees-priority-strip">
      <span>Outstanding balance</span>
      <strong>{formatCurrency(outstanding)}</strong>
    </section>
  );

  const renderInstantSection = () => (
    <section className="payfees-checkout-shell">
      <div className="payfees-checkout-head">
        <h2>Instant Payment</h2>
        <p>Set amount and pay now. Your method choice here is the only one used at checkout.</p>
      </div>

      <div className="payfees-method-grid">
        <button
          type="button"
          className={method === 'momo' ? 'active' : ''}
          onClick={() => setMethod('momo')}
        >
          <span className="method-icon"><PiDeviceMobile /></span>
          <span className="method-text">
            <strong>Mobile Money</strong>
            <small>MTN, Telecel, AirtelTigo</small>
          </span>
        </button>
        <button
          type="button"
          className={method === 'card' ? 'active' : ''}
          onClick={() => setMethod('card')}
        >
          <span className="method-icon"><PiCardholder /></span>
          <span className="method-text">
            <strong>Card</strong>
            <small>Visa / Mastercard</small>
          </span>
        </button>
        <button
          type="button"
          className={method === 'bank_transfer' ? 'active' : ''}
          onClick={() => setMethod('bank_transfer')}
        >
          <span className="method-icon"><PiBank /></span>
          <span className="method-text">
            <strong>Bank Transfer</strong>
            <small>Direct account transfer</small>
          </span>
        </button>
      </div>

      <div className="payfees-checkout-card">
        <label htmlFor="instant-amount" className="amount-label">Amount to pay</label>
        <input
          id="instant-amount"
          type="number"
          min="1"
          value={amount}
          onChange={(event) => setAmount(event.target.value)}
        />

        <p className="payfees-total-line">
          Total to pay <strong>{formatCurrency(localChargeBreakdown.checkoutTotal)}</strong>
          <span> (includes {formatCurrency(localChargeBreakdown.studentCharge)} processing fee)</span>
        </p>

        <button
          type="button"
          className="btn btn-primary payfees-primary-action"
          disabled={isSubmitting || instantAmount <= 0}
          onClick={() => startPaystack(undefined, method)}
        >
          {isSubmitting ? 'Opening secure checkout...' : 'Pay now'}
        </button>

        <p className="payfees-trust-note">
          <PiCheckCircle />
          {isPaystackReady ? 'Secured by Paystack' : 'Preparing secure checkout...'}
        </p>
      </div>
    </section>
  );

  const renderManualSection = () => {
    if (proofStatus === 'submitted') {
      return (
        <section className="payfees-panel payfees-manual">
          <h2>Manual payment submitted</h2>
          <p>Your proof is under review.</p>
          <button type="button" className="btn btn-primary" onClick={() => navigate('/fees')}>
            Back to Fees
          </button>
        </section>
      );
    }

    return (
      <section className="payfees-panel payfees-manual">
        <details className="manual-disclosure">
          <summary>
            <span>Pay physically at bank instead?</span>
            <small>Go pay and submit proof of payment</small>
          </summary>

          {manualChannels.length === 0 ? (
            <EmptyState
              icon={<PiBank />}
              title="No manual channels"
              message="No bank/manual payment channel is configured yet."
            />
          ) : (
            <>
              <div className="manual-channel-list">
                {manualChannels.map((channel) => (
                  <button
                    key={channel.id}
                    type="button"
                    className={`channel-card ${selectedChannelId === channel.id ? 'active' : ''}`}
                    onClick={() => setSelectedChannelId(channel.id)}
                  >
                    <h3>{channel.bankName || channel.label}</h3>
                    <p>Account Name: {channel.accountName || '-'}</p>
                    <p>Account Number: {channel.accountNumber || '-'}</p>
                    <p>Reference: {invoice?.invoiceCode || '-'}</p>
                  </button>
                ))}
              </div>

              <div className="instruction-banner">
                Use your reference code as payment reference at the bank.
              </div>

              <form className="manual-proof-form" onSubmit={submitManualProof}>
                <h3>Submit proof</h3>

                <label>
                  Bank
                  <select value={selectedChannelId} onChange={(event) => setSelectedChannelId(event.target.value)}>
                    {manualChannels.map((channel) => (
                      <option key={channel.id} value={channel.id}>
                        {channel.bankName || channel.label}
                      </option>
                    ))}
                  </select>
                </label>

                <label>
                  Amount paid
                  <input
                    type="number"
                    min="1"
                    required
                    value={amount}
                    onChange={(event) => setAmount(event.target.value)}
                  />
                </label>

                <label>
                  Slip or Teller Reference
                  <input
                    type="text"
                    required
                    value={proofReference}
                    onChange={(event) => setProofReference(event.target.value)}
                  />
                </label>

                <label>
                  Date of Payment
                  <input
                    type="date"
                    required
                    value={proofDate}
                    onChange={(event) => setProofDate(event.target.value)}
                  />
                </label>

                <label>
                  Upload pay-in slip (recommended)
                  <input type="file" onChange={(event) => setProofFile(event.target.files?.[0] || null)} />
                </label>

                <label>
                  Notes (optional)
                  <textarea rows={3} value={proofNote} onChange={(event) => setProofNote(event.target.value)} />
                </label>

                <button
                  type="submit"
                  className="btn btn-primary"
                  disabled={isSubmitting || Number(amount || 0) <= 0}
                >
                  {isSubmitting ? 'Submitting...' : 'Submit for verification'}
                </button>
              </form>
            </>
          )}
        </details>
      </section>
    );
  };

  return (
    <main className="main payfees-page">
      <Helmet>
        <title>Payments | Howfar</title>
      </Helmet>

      <section className="payfees-focus-head">
        <div className="payfees-topbar">
          <button
            type="button"
            className="back-btn"
            onClick={() => navigate('/fees')}
          >
            <PiArrowLeft />
            Back to Fees
          </button>
        </div>

        <div className="payfees-title-row">
          <h1 className="page-head">Pay Fees</h1>
          <p>Complete your payment quickly and securely.</p>
        </div>
      </section>

      {renderPaymentStatusNotice()}
      {renderProcessingState()}

      {error && <p className="payfees-error-text">{error}</p>}

      {shouldAutoVerifyReference ? null : isLoading ? (
        <div className="payfees-loading">
          <Skeleton style={{ width: '100%', height: 180 }} />
          <Skeleton style={{ width: '100%', height: 280 }} />
        </div>
      ) : !invoice ? (
        <EmptyState
          icon={<PiEye />}
          title="Invoice not found"
          message="Invoice not found. Please generate an invoice before paying."
        />
      ) : (
        <section className="payfees-main-grid">
          {renderBalanceBanner()}
          {renderInstantSection()}
          {renderManualSection()}
        </section>
      )}
    </main>
  );
}
