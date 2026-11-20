import { Helmet } from "react-helmet";
import { PiCardholder, PiChartBarHorizontal, PiStackBold, PiClockCounterClockwise, PiToolbox, PiArrowULeftDown, PiReadCvLogo, PiSealWarning, PiTrendUp, PiFiles, PiCaretRight, PiCaretDown, PiCaretUp, PiDeviceMobile, PiBank } from "react-icons/pi";
import { useState, useEffect, useCallback } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import "./Fees.css"
import { 
  ResponsiveContainer, Cell, 
  BarChart, Bar, XAxis, YAxis, CartesianGrid, 
  Tooltip, LabelList 
} from 'recharts';
import EmptyState from "../../components/ui/EmptyState";
import Skeleton from "../../components/ui/Skeleton";
import { api, safeRequest } from "../../lib/api";
import ReceiptModal from "./ReceiptModal";
import RequestModal from "../../components/ui/RequestModal";

const BREAKDOWN_PALETTE = [
  "#2f7df4",
  "#2f8c73",
  "#d75d6c",
  "#f39a2a",
  "#7a6df0",
  "#2f9eb2",
  "#8b6b4f",
  "#1f4f96"
];

export default function Fees() {
  const navigate = useNavigate();
  const location = useLocation();

  const [feesData, setFeesData] = useState({
    totalFees: 0,
    paidAmount: 0,
    arrears: 0,
    paymentHistory: [],
    feesBreakdown: []
  });
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState("");
  const [selectedReceipt, setSelectedReceipt] = useState(null);
  const [showRefundRequest, setShowRefundRequest] = useState(false);
  const [showStatementRequest, setShowStatementRequest] = useState(false);
  const [showProblemRequest, setShowProblemRequest] = useState(false);
  const [showAllPayments, setShowAllPayments] = useState(false);
  const [accessoryNotice, setAccessoryNotice] = useState(null);
  const [paymentNotice, setPaymentNotice] = useState(null);
  const [isMobileChart, setIsMobileChart] = useState(
    typeof window !== "undefined" ? window.matchMedia("(max-width: 768px)").matches : false
  );

  const breakdownChartData = feesData.feesBreakdown;

  const applySummaryData = useCallback((summary) => {
    const breakdown = summary.breakdown || summary.feesBreakdown || [];
    const payments = summary.paymentHistory || summary.payments || [];
    setFeesData({
      totalFees: Number(summary.totalAmount ?? summary.totalFees ?? 0),
      paidAmount: Number(summary.paidAmount ?? summary.totalPaid ?? 0),
      arrears: Number(
        summary.balance ??
          summary.arrears ??
          (summary.totalAmount ?? 0) - (summary.paidAmount ?? 0)
      ),
      feesBreakdown: breakdown.map((item, index) => ({
        name: item.name || item.item || `Fee ${index + 1}`,
        value: Number(item.value ?? item.amount ?? 0),
        color: item.color || BREAKDOWN_PALETTE[index % BREAKDOWN_PALETTE.length]
      })),
      paymentHistory: payments.map((payment, index) => ({
        id: payment.id || payment._id || `pay-${index}`,
        amount: payment.amount || 0,
        method: payment.method || payment.channel || "Bank",
        methodIcon: payment.methodIcon || (payment.channel === "momo" ? "ðŸ“±" : "ðŸ¦"),
        date: payment.date || payment.createdAt || "N/A",
        time: payment.time || "",
        status: payment.status || "completed",
        receiptId: payment.receiptId || payment.reference || "RCPT",
        channel: payment.channelLabel || payment.channel || "Payment"
      }))
    });
  }, []);

  useEffect(() => {
    if (typeof window === "undefined" || !window.matchMedia) return undefined;
    const media = window.matchMedia("(max-width: 768px)");
    const handleChange = (event) => setIsMobileChart(event.matches);
    setIsMobileChart(media.matches);
    if (media.addEventListener) {
      media.addEventListener("change", handleChange);
      return () => media.removeEventListener("change", handleChange);
    }
    media.addListener(handleChange);
    return () => media.removeListener(handleChange);
  }, []);

  useEffect(() => {
    const loadFees = async () => {
      setIsLoading(true);
      setError("");
      const { data, error: loadError } = await safeRequest(() => api.get("/fees/summary"));
      if (data) {
        const summary = data.summary || data.fees || data;
        const breakdown = summary.breakdown || summary.feesBreakdown || [];
        const payments = summary.paymentHistory || summary.payments || [];
        setFeesData({
          totalFees: Number(summary.totalAmount ?? summary.totalFees ?? 0),
          paidAmount: Number(summary.paidAmount ?? summary.totalPaid ?? 0),
          arrears: Number(
            summary.balance ??
              summary.arrears ??
              (summary.totalAmount ?? 0) - (summary.paidAmount ?? 0)
          ),
          feesBreakdown: breakdown.map((item, index) => ({
            name: item.name || item.item || `Fee ${index + 1}`,
            value: Number(item.value ?? item.amount ?? 0),
            color: item.color || BREAKDOWN_PALETTE[index % BREAKDOWN_PALETTE.length]
          })),
          paymentHistory: payments.map((payment, index) => ({
            id: payment.id || payment._id || `pay-${index}`,
            amount: payment.amount || 0,
            method: payment.method || payment.channel || "Bank",
            methodIcon: payment.methodIcon || (payment.channel === "momo" ? "📱" : "🏦"),
            date: payment.date || payment.createdAt || "N/A",
            time: payment.time || "",
            status: payment.status || "completed",
            receiptId: payment.receiptId || payment.reference || "RCPT",
            channel: payment.channelLabel || payment.channel || "Payment"
          }))
        });
      } else if (loadError) {
        setError(loadError);
        setFeesData({
          totalFees: 0,
          paidAmount: 0,
          arrears: 0,
          paymentHistory: [],
          feesBreakdown: []
        });
      }
      setIsLoading(false);
    };
    loadFees();
  }, []);

  useEffect(() => {
    const params = new URLSearchParams(location.search);
    const status = String(params.get("payment_status") || "").toLowerCase();
    if (!status) return;

    const reference = params.get("reference");
    const reason = params.get("reason");

    const refreshSummary = async () => {
      const { data } = await safeRequest(() => api.get("/fees/summary"));
      if (!data) return;
      const summary = data.summary || data.fees || data;
      applySummaryData(summary);
    };

    let refreshTimer = null;

    if (status === "success") {
      setPaymentNotice({
        tone: "success",
        message: `Payment confirmed${reference ? ` (${reference})` : ""}. Your fees summary has been refreshed.`
      });
      refreshSummary();
      refreshTimer = setTimeout(refreshSummary, 2500);
    } else if (status === "failed") {
      setPaymentNotice({
        tone: "error",
        message: reason || "Payment failed. Please try again or contact Accounts."
      });
      refreshSummary();
    } else if (status === "pending") {
      setPaymentNotice({
        tone: "warning",
        message: "Payment is still processing. Please refresh in a moment if your balance does not update."
      });
      refreshSummary();
    } else {
      setPaymentNotice(null);
    }

    navigate("/fees", { replace: true });

    return () => {
      if (refreshTimer) clearTimeout(refreshTimer);
    };
  }, [location.search, navigate, applySummaryData]);

  const formatCurrency = (amount) => {
    return `GH₵ ${amount.toFixed(2)}`;
  };
  const buildReceipt = (payment) => ({
    reference: payment.receiptId || payment.reference || "RCPT",
    date: payment.date || payment.createdAt || new Date().toISOString(),
    description: `${payment.method} fee payment`,
    amount: Number(payment.amount || 0),
    status: payment.status === "completed" ? "paid" : payment.status
  });

  const downloadReceipt = (receipt) => {
    if (!receipt) return;
    const content = [
      `Reference: ${receipt.reference}`,
      `Date: ${new Date(receipt.date).toLocaleString()}`,
      `Description: ${receipt.description}`,
      `Amount: ${formatCurrency(receipt.amount)}`,
      `Status: ${receipt.status}`
    ].join("\n");
    const blob = new Blob([content], { type: "text/plain" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `receipt-${receipt.reference}.txt`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
  };

  const printReceipt = (receipt) => {
    if (!receipt) return;
    const printWindow = window.open("", "PRINT", "height=600,width=800");
    if (!printWindow) return;
    printWindow.document.write(`<pre>${JSON.stringify(receipt, null, 2)}</pre>`);
    printWindow.document.close();
    printWindow.focus();
    printWindow.print();
    printWindow.close();
  };

  const handleViewReceipt = (payment) => {
    setSelectedReceipt(buildReceipt(payment));
  };

  const totalForChart =
    Number(feesData.totalFees) || Number(feesData.paidAmount) + Number(feesData.arrears) || 0;
  const paidPercent = totalForChart
    ? Math.round((Number(feesData.paidAmount) / totalForChart) * 100)
    : 0;
  const progressData = [
    { name: 'Paid', value: Number(feesData.paidAmount) || 0, fill: '#35ba78' },
    { name: 'Arrears', value: Number(feesData.arrears) || 0, fill: '#ee5e72' }
  ];

  const visiblePayments = showAllPayments
    ? feesData.paymentHistory
    : feesData.paymentHistory.slice(0, 5);
  const formatAmountParts = (value) => {
    const safeValue = Number(value) || 0;
    const [whole, decimal] = safeValue.toFixed(2).split(".");
    return { whole: Number(whole).toLocaleString(), decimal };
  };
  const totalFeeAmountParts = formatAmountParts(feesData.totalFees);

  const resolvePaymentMethodType = (payment) => {
    const source = `${payment.method || ""} ${payment.channel || ""}`.toLowerCase();
    if (source.includes("momo") || source.includes("mobile")) return "momo";
    if (source.includes("bank")) return "bank";
    return "other";
  };

  const renderPaymentMethodIcon = (payment) => {
    const methodType = resolvePaymentMethodType(payment);
    if (methodType === "momo") return <PiDeviceMobile />;
    if (methodType === "bank") return <PiBank />;
    return <PiCardholder />;
  };

  const getPaymentStatusLabel = (status) => {
    const normalized = String(status || "").toLowerCase();
    if (!normalized) return "Pending";
    if (normalized === "completed") return "Paid";
    return normalized.charAt(0).toUpperCase() + normalized.slice(1);
  };

  const handlePayNow = () => {
    navigate("/payments");
  };

  const submitAccessoryRequest = async ({ subject, message, priority, category }, successMessage) => {
    setAccessoryNotice(null);
    const { data, error } = await safeRequest(() =>
      api.post("/tickets", { subject, message, priority, category })
    );
    if (error) {
      setAccessoryNotice({ type: "error", message: error });
      return false;
    }
    const ticketId = data?._id || data?.id;
    setAccessoryNotice({
      type: "success",
      message: `${successMessage}${ticketId ? ` (Ticket #${ticketId})` : ""}`
    });
    return true;
  };

  return(
    <main className="main fees">
      <Helmet><title>Fees | Howfar</title></Helmet>
      <div className="fees-head">
        <h1 className="page-head">My Fees</h1>
        <div className="status-card">
          <span className="status-title">Status</span>
          <span className="status-content">Paying</span>
        </div>
      </div>
      <div className="greeting">
        <span>How far with fees this year? Get the details here.</span>
      </div>
      
      <hr />

        <div className="pay-now phone">
          <span className="pay-text"><span className="icon"><PiCardholder /></span>Pay your fees here.</span>
          <button onClick={handlePayNow}>Pay fees</button>
        </div>
        {paymentNotice && (
          <p className={`fees-payment-notice ${paymentNotice.tone}`}>
            {paymentNotice.message}
          </p>
        )}
        {error && (
          <div className="fees-error">
            <EmptyState
              icon={<PiTrendUp />}
              title="Unable to load fees"
              message={error}
            />
          </div>
        )}
        
      <div className="fees containers">
        <div className="fees-column">
          {/* Enhanced Fees Situation with Charts */}
          <div id="fees-progress" className="fees-situation container">
            <div className="container-head btn-success">
              <span className="head-text">Fees Situation</span>
              <span className="head-icon"><PiChartBarHorizontal /></span>
            </div>
            <div className="situation-content">
              <div className="chart-grid">
                {/* Main Progress Chart */}
                <div className="progress-chart-container">
                  <div className="chart-header">
                    <h3>Payment Progress</h3>
                    <span className="progress-percentage">
                      {paidPercent}%
                    </span>
                  </div>
                  <div className="progress-total">
                    Total fees: {formatCurrency(feesData.totalFees)}
                  </div>
                  <div className="progress-chart">
                    {isLoading ? (
                      <div className="skeleton-grid">
                        <Skeleton style={{ width: "100%", height: 24 }} />
                        <Skeleton style={{ width: "90%", height: 24 }} />
                      </div>
                    ) : totalForChart <= 0 ? (
                      <EmptyState
                        icon={<PiTrendUp />}
                        title="No fee activity yet"
                        message="Once invoices are issued, your progress will appear here."
                      />
                    ) : (
                      <ResponsiveContainer width="100%" height="100%">
                        <BarChart
                          data={progressData}
                          layout="horizontal"
                          margin={isMobileChart ? { left: 4, right: 8, top: 10, bottom: 4 } : { left: 6, right: 10, top: 14, bottom: 8 }}
                          barCategoryGap={isMobileChart ? "20%" : "24%"}
                          barSize={isMobileChart ? 46 : 58}
                        >
                          <CartesianGrid strokeDasharray="3 3" />
                          <XAxis
                            type="category"
                            dataKey="name"
                            axisLine={false}
                            tickLine={false}
                            tick={{ fontSize: isMobileChart ? 11 : 12, fontWeight: 600 }}
                          />
                          <YAxis
                            type="number"
                            domain={[0, totalForChart]}
                            axisLine={false}
                            tickLine={false}
                            tickFormatter={(value) => `GHS ${Math.round(value).toLocaleString()}`}
                            width={isMobileChart ? 52 : 70}
                            tick={{ fontSize: isMobileChart ? 9 : 11 }}
                          />
                          <Tooltip formatter={(value) => formatCurrency(value)} />
                          <Bar dataKey="value" radius={[10, 10, 0, 0]}>
                            {progressData.map((entry, index) => (
                              <Cell key={`cell-${index}`} fill={entry.fill} />
                            ))}
                            <LabelList
                              dataKey="value"
                              position="top"
                              formatter={(value) => formatCurrency(value)}
                              fill="#1f2937"
                              fontSize={isMobileChart ? 9 : 11}
                              fontWeight={600}
                            />
                          </Bar>
                        </BarChart>
                      </ResponsiveContainer>
                    )}
                  </div>
                </div>
              </div>
            </div>
          </div>

          <div id="fees-history" className="payment-history container">
            <div className="container-head btn-secondary">
              <span className="head-text">Payment History</span>
              <span className="head-icon"><PiClockCounterClockwise /></span>
            </div>

            {/* Payment Timeline */}
            <div className="payment-timeline">
                <div className="timeline-header">
                <h3>Recent Payments</h3>
                <span className="timeline-count">
                  {isLoading ? "..." : `${feesData.paymentHistory.length} payments`}
                </span>
              </div>

              <div className="timeline-container compact">
                {isLoading ? (
                  <div className="skeleton-grid">
                    {[0, 1, 2].map((item) => (
                      <div key={item} className="skeleton-card">
                        <Skeleton style={{ width: "40%", height: 12 }} />
                        <Skeleton style={{ width: "70%", height: 12 }} />
                        <Skeleton style={{ width: "60%", height: 12 }} />
                      </div>
                    ))}
                  </div>
                ) : feesData.paymentHistory.length === 0 ? (
                  <EmptyState
                    icon={<PiClockCounterClockwise />}
                    title="No payments yet"
                    message="Your payment history will show up here."
                  />
                ) : (
                  visiblePayments.map((payment, index) => (
                    <div className="compact-timeline-item" key={payment.id}>
                      {/* Timeline dot with connector */}
                      <div className="timeline-dot-connector">
                        <div className={`compact-dot status-${payment.status}`}>
                          {renderPaymentMethodIcon(payment)}
                        </div>
                        {index < visiblePayments.length - 1 && (
                          <div className="compact-connector"></div>
                        )}
                      </div>

                      {/* Compact payment card */}
                      <div
                        className="compact-payment-card"
                        role="button"
                        tabIndex={0}
                        onClick={() => handleViewReceipt(payment)}
                        onKeyDown={(event) => {
                          if (event.key === "Enter" || event.key === " ") {
                            event.preventDefault();
                            handleViewReceipt(payment);
                          }
                        }}
                      >
                        <div className="compact-card-header">
                          <div className="compact-method">
                            <span className="compact-method-icon">{renderPaymentMethodIcon(payment)}</span>
                            <span className="compact-method-name">{payment.method}</span>
                          </div>
                          <div className="compact-amount">
                            <span className="compact-amount-value">GH₵ {payment.amount.toLocaleString()}</span>
                          </div>
                        </div>

                        <div className="compact-card-body">
                          <div className="compact-info-row">
                            <span className="compact-date">
                              {(() => {
                                const raw = payment.date || '';
                                const parsed = new Date(raw);
                                const isValid = !Number.isNaN(parsed.getTime());
                                const dayLabel = raw.includes(',') ? raw.split(',')[0] : isValid ? parsed.toLocaleDateString('en-GB', { weekday: 'short' }) : raw;
                                const detailLabel = raw.includes(',') ? raw.split(',')[1]?.trim() : isValid ? parsed.toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' }) : '';
                                return (
                                  <>
                                    <span className="compact-date-day">{dayLabel}</span>
                                    <span className="compact-date-details">
                                      {detailLabel}{payment.time ? ` • ${payment.time}` : ''}
                                    </span>
                                  </>
                                );
                              })()}
                            </span>
                            <span className={`compact-status status-${payment.status}`}>
                              {getPaymentStatusLabel(payment.status)}
                            </span>
                          </div>
                        </div>
                      </div>
                    </div>
                  ))
                )}
              </div>

              {/* Compact Load More */}
              {!isLoading && feesData.paymentHistory.length > 0 && (
                <div className="compact-load-more">
                  <button className="compact-load-btn" onClick={() => setShowAllPayments((prev) => !prev)}>
                    {showAllPayments ? "Show Less Payments" : "Show More Payments"}
                    <span className="load-arrow" aria-hidden="true">
                      {showAllPayments ? <PiCaretUp /> : <PiCaretDown />}
                    </span>
                  </button>
                </div>
              )}
            </div>
          </div>

          <div id="fees-accessories" className="accessories container">
            <div className="container-head">
              <span className="head-text">Accessories</span>
              <span className="head-icon"><PiToolbox /></span>
            </div>
            <div className="accessories-content">
              <button
                className="accessories-item"
                type="button"
                aria-haspopup="dialog"
                onClick={() => {
                  setAccessoryNotice(null);
                  setShowRefundRequest(true);
                }}
              >
                <span className="item-icon"><PiArrowULeftDown /></span>
                <span className="item-content">Apply for a refund</span>
                <span className="item-trailing-icon" aria-hidden="true"><PiCaretRight /></span>
              </button>
              <button
                className="accessories-item"
                type="button"
                aria-haspopup="dialog"
                onClick={() => {
                  setAccessoryNotice(null);
                  setShowStatementRequest(true);
                }}
              >
                <span className="item-icon"><PiReadCvLogo /></span>
                <span className="item-content">Generate fees statement</span>
                <span className="item-trailing-icon" aria-hidden="true"><PiCaretRight /></span>
              </button>
              <button
                className="accessories-item"
                type="button"
                aria-haspopup="dialog"
                onClick={() => {
                  setAccessoryNotice(null);
                  setShowProblemRequest(true);
                }}
              >
                <span className="item-icon"><PiSealWarning /></span>
                <span className="item-content">Report a problem</span>
                <span className="item-trailing-icon" aria-hidden="true"><PiCaretRight /></span>
              </button>
            </div>
            {accessoryNotice && (
              <div
                className={`accessory-notice ${accessoryNotice.type === "success" ? "notice-success" : "notice-error"}`}
              >
                {accessoryNotice.message}
              </div>
            )}
          </div>
        </div>

        <div className="fees-column">
          {/* Fees Breakdown with Chart */}
          <div id="fees-breakdown" className="fees-components container">
            <div className="container-head btn-danger">
              <span className="head-text">Fees Breakdown</span>
              <span className="head-icon"><PiStackBold /></span>
            </div>
            <div className="component-items">
              {/* Chart Visualization */}
              <div className="breakdown-chart">
                <h3>Fees Composition</h3>
                {isLoading ? (
                  <div className="skeleton-grid">
                    <Skeleton style={{ width: "100%", height: 180 }} />
                  </div>
                ) : breakdownChartData.length === 0 ? (
                  <EmptyState
                    icon={<PiFiles />}
                    title="No breakdown available"
                    message="Fee components will appear once invoiced."
                  />
                ) : (
                  <ResponsiveContainer width="100%" height={isMobileChart ? 260 : 270}>
                    <BarChart
                      data={breakdownChartData}
                      layout="horizontal"
                      margin={isMobileChart ? { top: 12, right: 10, left: 8, bottom: 34 } : { top: 10, right: 10, left: 4, bottom: 40 }}
                      barCategoryGap={isMobileChart ? "18%" : "24%"}
                    >
                      <CartesianGrid strokeDasharray="3 3" />
                      <XAxis
                        dataKey="name"
                        angle={isMobileChart ? -18 : -22}
                        textAnchor="end"
                        height={isMobileChart ? 44 : 54}
                        interval={0}
                        tick={{ fontSize: isMobileChart ? 9 : 10 }}
                      />
                      <YAxis
                        tickFormatter={(value) => `GHS ${Math.round(value)}`}
                        tick={{ fontSize: isMobileChart ? 9 : 10 }}
                      />
                      <Tooltip formatter={(value) => formatCurrency(value)} />
                      <Bar dataKey="value" radius={[10, 10, 0, 0]} barSize={isMobileChart ? 30 : 38}>
                        {breakdownChartData.map((entry, index) => (
                          <Cell key={`cell-${index}`} fill={entry.color} />
                        ))}
                      </Bar>
                    </BarChart>
                  </ResponsiveContainer>
                )}
              </div>

              {/* Original Breakdown Items */}
              {isLoading ? (
                <div className="skeleton-grid">
                  {[0, 1, 2].map((item) => (
                    <div key={item} className="skeleton-card">
                      <Skeleton style={{ width: "60%", height: 12 }} />
                      <Skeleton style={{ width: "40%", height: 12 }} />
                    </div>
                  ))}
                </div>
              ) : breakdownChartData.length === 0 ? null : (
                breakdownChartData.map((item, index) => {
                  const amountParts = formatAmountParts(item.value);
                  return (
                    <div className="ind-item breakdown-item" key={index} style={{ "--fee-color": item.color }}>
                      <div className="icon-with-name">
                        <span className="item-dot" aria-hidden="true"></span>
                        <span className="item-name">{item.name}</span>
                      </div>
                      <div className="line-design">
                        <span className="circle"></span>
                        <span className="line"></span>
                        <span className="circle"></span>
                      </div>
                      <span className="item-amount">
                        {amountParts.whole}
                        <span className="dec">.{amountParts.decimal}</span>
                      </span>
                    </div>
                  );
                })
              )}

              {!isLoading && breakdownChartData.length > 0 && (
                <>
                  <span className="total-line"></span>
                  <div className="ind-item total">
                    <div className="icon-with-name">
                      <span className="item-name">Total fees</span>
                    </div>
                    <div className="line-design">
                      <span className="circle"></span>
                      <span className="line"></span>
                      <span className="circle"></span>
                    </div>
                    <span className="item-amount">
                      {totalFeeAmountParts.whole}
                      <span className="dec">.{totalFeeAmountParts.decimal}</span>
                    </span>
                  </div>
                  <span className="total-line"></span>
                  <span className="vertical-line"></span>
                  <div className="fees-info">
                    <span className="info-text">You are to pay&nbsp;
                      <span className="total-amount">
                        {formatCurrency(feesData.totalFees)}
                      </span>&nbsp;in total for 2024/2025 academic year, before 30th September.
                    </span>
                  </div>
                </>
              )}
            </div>
          </div>

        </div>
      </div>
      {selectedReceipt && (
        <ReceiptModal
          receipt={selectedReceipt}
          onClose={() => setSelectedReceipt(null)}
          onDownload={() => downloadReceipt(selectedReceipt)}
          onPrint={() => printReceipt(selectedReceipt)}
        />
      )}

      <RequestModal
        isOpen={showRefundRequest}
        title="Refund request"
        category="Fees - Refund"
        onClose={() => setShowRefundRequest(false)}
        onSubmit={(payload) => submitAccessoryRequest(payload, "Refund request submitted")}
      />
      <RequestModal
        isOpen={showStatementRequest}
        title="Fees statement"
        category="Fees - Statement"
        mode="statement_range"
        submitLabel="Generate fees statement"
        onClose={() => setShowStatementRequest(false)}
        onSubmit={(payload) => submitAccessoryRequest(payload, "Statement request submitted")}
      />
      <RequestModal
        isOpen={showProblemRequest}
        title="Report a fees problem"
        category="Fees - Problem"
        onClose={() => setShowProblemRequest(false)}
        onSubmit={(payload) => submitAccessoryRequest(payload, "Issue reported")}
      />
    </main>
  )
}
