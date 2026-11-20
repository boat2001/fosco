import { Helmet } from 'react-helmet';
import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  PiCardholder,
  PiClockCounterClockwise,
  PiBank,
  PiReceipt
} from 'react-icons/pi';
import EmptyState from '../../components/ui/EmptyState';
import Skeleton from '../../components/ui/Skeleton';
import { api, safeRequest } from '../../lib/api';
import './Fees.css';

const formatCurrency = (value) => `GHS ${Number(value || 0).toLocaleString(undefined, {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2
})}`;

const mapStateLabel = (invoice = {}) => {
  if (invoice.paymentStateLabel) return invoice.paymentStateLabel;
  if (invoice.paymentState === 'PAID') return 'Paid';
  if (invoice.paymentState === 'PARTIALLY_PAID') return 'Partially Paid';
  return 'Unpaid';
};

export default function FeesOverview() {
  const navigate = useNavigate();
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState('');
  const [invoice, setInvoice] = useState(null);
  const [history, setHistory] = useState([]);

  useEffect(() => {
    const loadInvoice = async () => {
      setIsLoading(true);
      setError('');

      const { data, error: loadError } = await safeRequest(() =>
        api.get('/payments/invoice/current')
      );

      if (data) {
        const nextInvoice = data.invoice || null;
        const nextHistory = Array.isArray(data.history) ? data.history : [];
        setInvoice(nextInvoice);
        setHistory(nextHistory);
      } else {
        setInvoice(null);
        setHistory([]);
        setError(loadError || 'Unable to load fee invoice.');
      }

      setIsLoading(false);
    };

    loadInvoice();
  }, []);

  const summary = useMemo(() => {
    const totalAmount = Number(invoice?.totalAmount || 0);
    const amountPaidVerified = Number(invoice?.amountPaidVerified || 0);
    const amountPendingReview = Number(invoice?.amountPendingReview || 0);
    const outstanding = Number(invoice?.outstanding || 0);
    const paymentStateLabel = mapStateLabel(invoice || {});

    return {
      totalAmount,
      amountPaidVerified,
      amountPendingReview,
      outstanding,
      paymentStateLabel,
      projectedOutstanding: Math.max(outstanding - amountPendingReview, 0)
    };
  }, [invoice]);

  return (
    <main className="main fees fees-v2">
      <Helmet>
        <title>Fees Overview | Howfar</title>
      </Helmet>

      <div className="fees-v2-header">
        <h1 className="page-head">Fees / Payments Overview</h1>
        <p className="fees-v2-subtext">
          Instant methods confirm automatically. Manual methods require verification.
        </p>
      </div>

      {isLoading ? (
        <div className="fees-v2-loading-grid">
          <Skeleton style={{ width: '100%', height: 130 }} />
          <Skeleton style={{ width: '100%', height: 130 }} />
          <Skeleton style={{ width: '100%', height: 180 }} />
        </div>
      ) : error ? (
        <EmptyState
          icon={<PiReceipt />}
          title="Unable to load fees"
          message={error}
        />
      ) : !invoice ? (
        <EmptyState
          icon={<PiReceipt />}
          title="No invoice found"
          message="Invoice not found. Please generate an invoice before paying."
        />
      ) : (
        <>
          <section className="fees-v2-cards">
            <article className="fees-v2-card official-card">
              <span className="fees-v2-label">Official Outstanding</span>
              <strong className="fees-v2-value">{formatCurrency(summary.outstanding)}</strong>
              <p className="fees-v2-note">This updates only after payments are verified.</p>
            </article>

            {summary.amountPendingReview > 0 && (
              <article className="fees-v2-card pending-card">
                <span className="fees-v2-label">Payments Under Review</span>
                <strong className="fees-v2-value">{formatCurrency(summary.amountPendingReview)}</strong>
                <p className="fees-v2-note">Submitted proofs awaiting verification.</p>
                <p className="fees-v2-footnote">
                  If verified, your outstanding becomes: {formatCurrency(summary.projectedOutstanding)}
                </p>
              </article>
            )}

            <article className="fees-v2-card invoice-card">
              <div className="invoice-head">
                <span className="fees-v2-label">Current Invoice</span>
                {summary.amountPendingReview > 0 && <span className="invoice-badge">UNDER REVIEW</span>}
              </div>
              <div className="invoice-lines">
                <div><span>Total Fees:</span><strong>{formatCurrency(summary.totalAmount)}</strong></div>
                <div><span>Verified Paid:</span><strong>{formatCurrency(summary.amountPaidVerified)}</strong></div>
                <div><span>Under Review:</span><strong>{formatCurrency(summary.amountPendingReview)}</strong></div>
                <div><span>Status:</span><strong>{summary.paymentStateLabel}</strong></div>
              </div>
            </article>
          </section>

          <section className="fees-v2-actions">
            <button
              type="button"
              className="btn btn-primary fees-v2-primary"
              onClick={() => navigate('/fees/pay?mode=instant')}
            >
              <PiCardholder />
              Pay Now (Instant)
            </button>
            <button
              type="button"
              className="btn btn-secondary fees-v2-secondary"
              onClick={() => navigate('/fees/pay?mode=manual')}
            >
              <PiBank />
              Pay at Bank (Manual)
            </button>
            <button
              type="button"
              className="btn btn-outline fees-v2-outline"
              onClick={() => navigate('/fees/pay?mode=history')}
            >
              <PiClockCounterClockwise />
              Payment History
            </button>
          </section>

          <p className="fees-v2-nudge">
            Instant methods confirm automatically. Manual methods require verification.
          </p>

          <section className="fees-v2-history-preview">
            <h2>Recent Payments</h2>
            {history.length === 0 ? (
              <p className="fees-v2-muted">No payments yet.</p>
            ) : (
              history.slice(0, 4).map((item) => (
                <div key={item.id} className="fees-v2-history-row">
                  <span>{formatCurrency(item.amount)} - {item.channelLabel || 'Payment'}</span>
                  <span className={`status-chip status-${String(item.status || '').toLowerCase()}`}>
                    {item.statusLabel || item.status}
                  </span>
                </div>
              ))
            )}
          </section>
        </>
      )}
    </main>
  );
}
