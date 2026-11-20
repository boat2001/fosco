import { useCallback, useEffect, useMemo, useState } from "react";
import { Helmet } from "react-helmet";
import {
  PiArrowsClockwise,
  PiCheckCircle,
  PiFiles,
  PiMagnifyingGlass,
  PiMoney,
  PiReceipt,
  PiWarningCircle,
  PiX
} from "react-icons/pi";
import StatCard from "../../components/ui/StatCard";
import PageHeader from "../../components/ui/PageHeader";
import "../MvpPages.css";
import "./Reconciliation.css";
import { api, safeRequest } from "../../lib/api";

const KPI_DEFINITIONS = [
  { id: "receipts_issued", label: "Receipts Issued", icon: <PiReceipt />, pairId: "receipt_requests" },
  { id: "receipt_requests", label: "Receipt Requests", icon: <PiFiles />, pairId: "receipts_issued" },
  { id: "statements_issued", label: "Statements Issued", icon: <PiFiles />, pairId: "statement_requests" },
  { id: "statement_requests", label: "Statement Requests", icon: <PiFiles />, pairId: "statements_issued" },
  { id: "refunds_approved", label: "Refunds Approved", icon: <PiMoney />, pairId: "refund_requests" },
  { id: "refund_requests", label: "Refund Requests", icon: <PiMoney />, pairId: "refunds_approved" },
  { id: "issues_resolved", label: "Issues Resolved", icon: <PiCheckCircle />, pairId: "issues_reported" },
  { id: "issues_reported", label: "Issues Reported", icon: <PiWarningCircle />, pairId: "issues_resolved" }
];

const CARD_KPI_OPTIONS = [
  ["receipts_issued", "receipt_requests"],
  ["statements_issued", "statement_requests"],
  ["refunds_approved", "refund_requests"],
  ["issues_resolved", "issues_reported"]
];

const DEFAULT_KPI_SELECTION = [
  "receipts_issued",
  "statements_issued",
  "refunds_approved",
  "issues_resolved"
];

const DEMO_LEVELS = ["Level 100", "Level 200", "Level 300", "Level 400"];

const DEMO_REQUEST_TICKETS = [
  {
    id: "demo-receipt-001",
    subject: "Need receipt for hostel clearance",
    category: "Receipt",
    message: "I paid the balance yesterday and need the receipt for hostel clearance before Friday.",
    amount: 1200,
    sender: "Ama Osei",
    priority: "High",
    status: "open",
    createdAt: "2026-04-11T09:12:00.000Z"
  },
  {
    id: "demo-receipt-002",
    subject: "Receipt reprint for bursary claim",
    category: "Receipt",
    message: "Please reissue my semester receipt because the first copy was misplaced during submission.",
    amount: 2200,
    sender: "Kweku Appiah",
    priority: "Medium",
    status: "resolved",
    createdAt: "2026-04-10T14:35:00.000Z"
  },
  {
    id: "demo-receipt-003",
    subject: "Receipt request after bank payment",
    category: "Receipt",
    message: "I paid through the bank teller and need the official receipt attached to my account.",
    amount: 900,
    sender: "Mabel Sarpong",
    priority: "Medium",
    status: "in_progress",
    createdAt: "2026-04-09T08:20:00.000Z"
  },
  {
    id: "demo-receipt-004",
    subject: "Receipt needed for scholarship office",
    category: "Receipt",
    message: "The scholarship office requested the latest school fee receipt with my student details.",
    amount: 700,
    sender: "Yaw Frimpong",
    priority: "High",
    status: "resolved",
    createdAt: "2026-04-08T16:05:00.000Z"
  },
  {
    id: "demo-receipt-005",
    subject: "Partial payment receipt follow-up",
    category: "Receipt",
    message: "I only received the payment confirmation SMS. I still need the formal receipt.",
    amount: 650,
    sender: "Esi Boadi",
    priority: "Low",
    status: "open",
    createdAt: "2026-04-08T10:48:00.000Z"
  },
  {
    id: "demo-receipt-006",
    subject: "Urgent receipt for registration",
    category: "Receipt",
    message: "Registration closes this evening and I need a copy of the receipt to complete the process.",
    amount: 1100,
    sender: "Kojo Mensah",
    priority: "High",
    status: "resolved",
    createdAt: "2026-04-07T12:16:00.000Z"
  },
  {
    id: "demo-receipt-007",
    subject: "Receipt correction on name",
    category: "Receipt",
    message: "My surname was misspelled on the first receipt. Kindly issue a corrected version.",
    amount: 900,
    sender: "Abena Owusu",
    priority: "Medium",
    status: "in_progress",
    createdAt: "2026-04-06T09:42:00.000Z"
  },
  {
    id: "demo-receipt-008",
    subject: "Requesting duplicate receipt",
    category: "Receipt",
    message: "I need a duplicate receipt for submission to the departmental office.",
    amount: 850,
    sender: "Samuel Nartey",
    priority: "Low",
    status: "resolved",
    createdAt: "2026-04-05T15:27:00.000Z"
  },
  {
    id: "demo-statement-001",
    subject: "Statement for visa documentation",
    category: "Statement",
    message: "Please issue a fee statement covering both semesters for my embassy documentation.",
    statementWindow: "2025/2026 academic year",
    sender: "Priscilla Antwi",
    priority: "High",
    status: "open",
    createdAt: "2026-04-11T11:03:00.000Z"
  },
  {
    id: "demo-statement-002",
    subject: "Detailed payment statement request",
    category: "Statement",
    message: "I need a detailed breakdown of all payments made since admission.",
    statementWindow: "Since admission",
    sender: "Ibrahim Fuseini",
    priority: "Medium",
    status: "resolved",
    createdAt: "2026-04-10T09:24:00.000Z"
  },
  {
    id: "demo-statement-003",
    subject: "Statement needed for sponsor",
    category: "Statement",
    message: "My sponsor requires an updated statement showing tuition, arrears, and payments made.",
    statementWindow: "Jan 2026 - Apr 2026",
    sender: "Naana Asare",
    priority: "Medium",
    status: "in_progress",
    createdAt: "2026-04-09T13:55:00.000Z"
  },
  {
    id: "demo-statement-004",
    subject: "Statement request for transfer",
    category: "Statement",
    message: "Kindly prepare a fee statement for my inter-school transfer processing.",
    statementWindow: "2025/2026 Semester 2",
    sender: "Justice Ampofo",
    priority: "High",
    status: "resolved",
    createdAt: "2026-04-08T07:46:00.000Z"
  },
  {
    id: "demo-statement-005",
    subject: "Outstanding balance statement",
    category: "Statement",
    message: "I want to confirm the exact amount outstanding before I make the next payment.",
    statementWindow: "Current semester",
    sender: "Diana Kumi",
    priority: "Low",
    status: "open",
    createdAt: "2026-04-07T17:11:00.000Z"
  },
  {
    id: "demo-statement-006",
    subject: "Semester statement for finance office",
    category: "Statement",
    message: "Please issue the current semester statement with official stamp for my employer.",
    statementWindow: "2025/2026 Semester 2",
    sender: "Michael Boateng",
    priority: "Medium",
    status: "resolved",
    createdAt: "2026-04-07T08:37:00.000Z"
  },
  {
    id: "demo-statement-007",
    subject: "Historic fee statement request",
    category: "Statement",
    message: "I need a statement covering the previous academic year and this current semester.",
    statementWindow: "2024/2025 to 2025/2026",
    sender: "Rita Tandoh",
    priority: "Medium",
    status: "in_progress",
    createdAt: "2026-04-06T10:29:00.000Z"
  },
  {
    id: "demo-statement-008",
    subject: "Statement for loan application",
    category: "Statement",
    message: "The bank has asked for an official statement of fees paid and outstanding balance.",
    statementWindow: "Last 12 months",
    sender: "Kwabena Sefa",
    priority: "High",
    status: "resolved",
    createdAt: "2026-04-05T14:13:00.000Z"
  },
  {
    id: "demo-refund-001",
    subject: "Refund request for duplicate payment",
    category: "Refund",
    message: "I mistakenly made the same payment twice and need a refund for the extra amount.",
    refundAmount: 850,
    sender: "Josephine Arhin",
    priority: "High",
    status: "open",
    createdAt: "2026-04-11T08:44:00.000Z"
  },
  {
    id: "demo-refund-002",
    subject: "Approved refund follow-up",
    category: "Refund",
    message: "Following the approved course withdrawal, kindly process the applicable refund.",
    refundAmount: 1200,
    sender: "Richard Quaye",
    priority: "Medium",
    status: "resolved",
    createdAt: "2026-04-10T12:22:00.000Z"
  },
  {
    id: "demo-refund-003",
    subject: "Refund for hostel fee adjustment",
    category: "Refund",
    message: "My hostel allocation changed and the finance office asked me to request the excess refund here.",
    refundAmount: 600,
    sender: "Mildred Yeboah",
    priority: "Medium",
    status: "in_progress",
    createdAt: "2026-04-09T15:08:00.000Z"
  },
  {
    id: "demo-refund-004",
    subject: "Refund after deferred admission",
    category: "Refund",
    message: "I deferred my admission and was advised to request refund processing for the paid fees.",
    refundAmount: 1500,
    sender: "Benjamin Ackah",
    priority: "High",
    status: "resolved",
    createdAt: "2026-04-08T11:57:00.000Z"
  },
  {
    id: "demo-refund-005",
    subject: "Transport fee refund request",
    category: "Refund",
    message: "The transport fee was added in error to my invoice. Please process the correction and refund.",
    refundAmount: 280,
    sender: "Angela Ofori",
    priority: "Low",
    status: "open",
    createdAt: "2026-04-07T13:18:00.000Z"
  },
  {
    id: "demo-refund-006",
    subject: "Refund request for overpayment",
    category: "Refund",
    message: "I paid more than my outstanding balance and need the excess credited back or refunded.",
    refundAmount: 430,
    sender: "Daniel Tetteh",
    priority: "Medium",
    status: "resolved",
    createdAt: "2026-04-06T16:34:00.000Z"
  },
  {
    id: "demo-refund-007",
    subject: "Medical fee refund request",
    category: "Refund",
    message: "I was exempted from the medical fee after payment and need the approved refund processed.",
    refundAmount: 350,
    sender: "Patience Addae",
    priority: "Medium",
    status: "in_progress",
    createdAt: "2026-04-05T09:51:00.000Z"
  },
  {
    id: "demo-refund-008",
    subject: "Refund status reminder",
    category: "Refund",
    message: "Please confirm the status of the refund approved by the accounts office last week.",
    refundAmount: 950,
    sender: "Emmanuel Koomson",
    priority: "High",
    status: "resolved",
    createdAt: "2026-04-04T14:06:00.000Z"
  }
].map((item, index) => ({
  ...item,
  studentLevel: item.studentLevel || DEMO_LEVELS[index % DEMO_LEVELS.length]
}));

const toList = (value) => {
  if (Array.isArray(value)) return value;
  if (Array.isArray(value?.items)) return value.items;
  if (Array.isArray(value?.data)) return value.data;
  return [];
};

const normalizeTicketStatus = (value) => {
  const normalized = String(value || "open").trim().toLowerCase().replace(/\s+/g, "_");
  if (normalized === "received") return "open";
  if (normalized === "review" || normalized === "inprogress") return "in_progress";
  if (normalized === "resolved" || normalized === "closed") return "resolved";
  if (normalized === "approved") return "resolved";
  return normalized || "open";
};

const resolveTicketType = (item) => {
  const raw = [item?.category, item?.subject, item?.message]
    .filter(Boolean)
    .join(" ")
    .toLowerCase();

  if (raw.includes("refund")) return "refund";
  if (raw.includes("statement")) return "statement";
  if (raw.includes("receipt")) return "receipt";
  return "other";
};

const normalizeIssueStatus = (value) => {
  const normalized = String(value || "open").trim().toLowerCase().replace(/\s+/g, "_");
  if (normalized === "matched" || normalized === "resolved" || normalized === "closed") return "resolved";
  if (normalized === "investigating" || normalized === "in_progress") return "investigating";
  return "open";
};

const formatCount = (value) => Number(value || 0).toLocaleString();

const formatDate = (value) => {
  if (!value) return "-";
  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) return "-";
  return parsed.toLocaleDateString("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric"
  });
};

const requestItemStatus = (item) => {
  const type = resolveTicketType(item);
  const isResolved = normalizeTicketStatus(item?.status) === "resolved";

  if (!isResolved) return "request";
  if (type === "refund") return "approved";
  return "issued";
};

const requestCompletionLabel = (item) => {
  const itemStatus = requestItemStatus(item);
  if (itemStatus === "approved") return "Approved";
  if (itemStatus === "issued") return "Issued";
  return "";
};

const sortRequestsForLane = (items = []) =>
  [...items].sort((left, right) => {
    const leftStatus = requestItemStatus(left);
    const rightStatus = requestItemStatus(right);

    if (leftStatus !== rightStatus) {
      return leftStatus === "request" ? -1 : 1;
    }

    const leftTime = new Date(left?.createdAt || 0).getTime() || 0;
    const rightTime = new Date(right?.createdAt || 0).getTime() || 0;
    return rightTime - leftTime;
  });

const formatCurrency = (value) => `GHS ${Number(value || 0).toLocaleString(undefined, {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2
})}`;

export default function Reconciliation() {
  const [tickets, setTickets] = useState([]);
  const [demoTickets, setDemoTickets] = useState(DEMO_REQUEST_TICKETS);
  const [entries, setEntries] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState("");
  const [selectedKpis, setSelectedKpis] = useState(DEFAULT_KPI_SELECTION);
  const [openMenuSlot, setOpenMenuSlot] = useState(null);
  const [selectedRequest, setSelectedRequest] = useState(null);
  const [isRequestSaving, setIsRequestSaving] = useState(false);
  const [requestActionError, setRequestActionError] = useState("");
  const [requestSearch, setRequestSearch] = useState("");
  const [requestStatusFilter, setRequestStatusFilter] = useState("all");
  const [requestLevelFilter, setRequestLevelFilter] = useState("all");

  const loadWorkspace = useCallback(async () => {
    setIsLoading(true);
    setError("");

    const [ticketRes, entryRes] = await Promise.all([
      safeRequest(() => api.get("/tickets")),
      safeRequest(() => api.get("/reconciliation"))
    ]);

    const nextErrors = [];
    if (ticketRes.error) nextErrors.push(`Requests: ${ticketRes.error}`);
    if (entryRes.error) nextErrors.push(`Issues: ${entryRes.error}`);

    setTickets(toList(ticketRes.data));
    setEntries(toList(entryRes.data));
    setError(nextErrors.join(" | "));
    setIsLoading(false);
  }, []);

  useEffect(() => {
    loadWorkspace();
  }, [loadWorkspace]);

  const liveReconTickets = useMemo(
    () => tickets.filter((item) => ["receipt", "statement", "refund"].includes(resolveTicketType(item))),
    [tickets]
  );

  const displayTickets = liveReconTickets.length > 0 ? liveReconTickets : demoTickets;

  useEffect(() => {
    const handleOutsideInteraction = (event) => {
      const target = event.target;
      if (!(target instanceof Element)) return;
      if (!target.closest(".kpi-swap-menu")) {
        setOpenMenuSlot(null);
      }
    };

    const handleEscapeClose = (event) => {
      if (event.key === "Escape") {
        setOpenMenuSlot(null);
        setSelectedRequest(null);
      }
    };

    document.addEventListener("mousedown", handleOutsideInteraction);
    document.addEventListener("touchstart", handleOutsideInteraction);
    document.addEventListener("keydown", handleEscapeClose);

    return () => {
      document.removeEventListener("mousedown", handleOutsideInteraction);
      document.removeEventListener("touchstart", handleOutsideInteraction);
      document.removeEventListener("keydown", handleEscapeClose);
    };
  }, []);

  const metricValues = useMemo(() => {
    const receiptRequests = displayTickets.filter((item) => resolveTicketType(item) === "receipt");
    const statementRequests = displayTickets.filter((item) => resolveTicketType(item) === "statement");
    const refundRequests = displayTickets.filter((item) => resolveTicketType(item) === "refund");

    const receiptsIssued = receiptRequests.filter(
      (item) => normalizeTicketStatus(item.status) === "resolved"
    ).length;
    const statementsIssued = statementRequests.filter(
      (item) => normalizeTicketStatus(item.status) === "resolved"
    ).length;
    const refundsApproved = refundRequests.filter(
      (item) => normalizeTicketStatus(item.status) === "resolved"
    ).length;
    const issuesResolved = entries.filter(
      (item) => normalizeIssueStatus(item.status) === "resolved"
    ).length;

    return {
      receipts_issued: receiptsIssued,
      receipt_requests: receiptRequests.length,
      statements_issued: statementsIssued,
      statement_requests: statementRequests.length,
      refunds_approved: refundsApproved,
      refund_requests: refundRequests.length,
      issues_resolved: issuesResolved,
      issues_reported: entries.length
    };
  }, [displayTickets, entries]);

  const requestLevelOptions = useMemo(
    () =>
      Array.from(
        new Set(
          displayTickets
            .map((item) => item.studentLevel || item.level)
            .filter(Boolean)
        )
      ).sort((left, right) => left.localeCompare(right, undefined, { numeric: true })),
    [displayTickets]
  );

  const filteredRequests = useMemo(() => {
    const normalizedQuery = requestSearch.trim().toLowerCase();

    return displayTickets.filter((item) => {
      const normalizedStatus = normalizeTicketStatus(item.status);
      const itemLevel = item.studentLevel || item.level || "";
      const matchesSearch =
        !normalizedQuery ||
        [
          item.subject,
          item.message,
          item.sender,
          item.category,
          itemLevel,
          resolveTicketType(item)
        ]
          .filter(Boolean)
          .some((value) => String(value).toLowerCase().includes(normalizedQuery));

      const matchesStatus =
        requestStatusFilter === "all" ||
        (requestStatusFilter === "request" &&
          ["open", "in_progress", "investigating", "request"].includes(normalizedStatus)) ||
        (requestStatusFilter === "completed" && normalizedStatus === "resolved") ||
        (requestStatusFilter === "declined" && normalizedStatus === "closed");

      const matchesLevel =
        requestLevelFilter === "all" ||
        String(itemLevel).toLowerCase() === requestLevelFilter.toLowerCase();

      return matchesSearch && matchesStatus && matchesLevel;
    });
  }, [displayTickets, requestLevelFilter, requestSearch, requestStatusFilter]);

  const requestSections = useMemo(
    () => [
      {
        id: "receipt",
        title: "Receipt Requests",
        icon: <PiReceipt />,
        items: sortRequestsForLane(filteredRequests.filter((item) => resolveTicketType(item) === "receipt"))
      },
      {
        id: "statement",
        title: "Statement Requests",
        icon: <PiFiles />,
        items: sortRequestsForLane(filteredRequests.filter((item) => resolveTicketType(item) === "statement"))
      },
      {
        id: "refund",
        title: "Refund Requests",
        icon: <PiMoney />,
        items: sortRequestsForLane(filteredRequests.filter((item) => resolveTicketType(item) === "refund"))
      }
    ],
    [filteredRequests]
  );

  const cards = useMemo(
    () =>
      selectedKpis.map((metricId, index) => {
        const allowedIds = CARD_KPI_OPTIONS[index] || [];
        const resolvedMetricId = allowedIds.includes(metricId) ? metricId : allowedIds[0];
        const metric = KPI_DEFINITIONS.find((item) => item.id === resolvedMetricId) || KPI_DEFINITIONS[0];

        return {
          slot: index,
          id: metric.id,
          label: metric.label,
          icon: metric.icon,
          value: formatCount(metricValues[metric.id]),
          options: allowedIds
            .map((id) => KPI_DEFINITIONS.find((item) => item.id === id))
            .filter(Boolean)
        };
      }),
    [metricValues, selectedKpis]
  );

  const handleMetricSwap = useCallback((slotIndex, metricId) => {
    setSelectedKpis((current) => {
      const allowedIds = CARD_KPI_OPTIONS[slotIndex] || [];
      if (!allowedIds.includes(metricId)) return current;

      const next = [...current];
      next[slotIndex] = metricId;
      return next;
    });
  }, []);

  const closeRequestModal = useCallback(() => {
    setSelectedRequest(null);
    setRequestActionError("");
    setIsRequestSaving(false);
  }, []);

  const requestActionConfig = useMemo(() => {
    if (!selectedRequest) return null;

    const type = resolveTicketType(selectedRequest);
    const status = normalizeTicketStatus(selectedRequest.status);
    const approveLabel =
      type === "refund"
        ? "Approve refund"
        : type === "statement"
          ? "Issue statement"
          : "Issue receipt";

    if (status === "resolved" || status === "closed") {
      return null;
    }

    return {
      primary: { label: approveLabel, nextStatus: "resolved", tone: "primary" },
      secondary: { label: "Decline", nextStatus: "closed", tone: "danger" }
    };
  }, [selectedRequest]);

  const requestCompletionStateLabel = selectedRequest ? requestCompletionLabel(selectedRequest) : "";
  const selectedRequestVisualStatus = selectedRequest ? requestItemStatus(selectedRequest) : "request";

  const updateRequestStatus = useCallback(async (nextStatus) => {
    if (!selectedRequest?.id || !nextStatus) return;

    setRequestActionError("");
    setIsRequestSaving(true);

    const applyLocalUpdate = (updater) => {
      if (tickets.length > 0) {
        setTickets((current) => current.map((item) => (item.id === selectedRequest.id ? updater(item) : item)));
      } else {
        setDemoTickets((current) => current.map((item) => (item.id === selectedRequest.id ? updater(item) : item)));
      }
      setSelectedRequest((current) => (current ? updater(current) : current));
    };

    const normalizeUpdatedTicket = (item, source = {}) => ({
      ...item,
      ...source,
      status: normalizeTicketStatus(source.status || nextStatus)
    });

    if (String(selectedRequest.id).startsWith("demo-") || tickets.length === 0) {
      applyLocalUpdate((item) => normalizeUpdatedTicket(item));
      setIsRequestSaving(false);
      return;
    }

    const { data, error: updateError } = await safeRequest(() =>
      api.patch(`/tickets/${selectedRequest.id}`, { status: nextStatus })
    );

    if (updateError) {
      setRequestActionError(updateError);
      setIsRequestSaving(false);
      return;
    }

    applyLocalUpdate((item) => normalizeUpdatedTicket(item, data || {}));
    setIsRequestSaving(false);
  }, [selectedRequest, tickets.length]);

  const selectedRequestFacts = useMemo(() => {
    if (!selectedRequest) return [];

    const facts = [
      { label: "Submitted", value: formatDate(selectedRequest.createdAt) },
      { label: "Sender", value: selectedRequest.sender || "Student" },
      { label: "Level", value: selectedRequest.studentLevel || selectedRequest.level || "Not captured" }
    ];

    const type = resolveTicketType(selectedRequest);

    if (type === "receipt") {
      const receiptAmount =
        selectedRequest.amount ??
        selectedRequest.receiptAmount ??
        selectedRequest.paymentAmount ??
        selectedRequest.metadata?.amount ??
        selectedRequest.metadata?.paymentAmount;

      if (receiptAmount != null) {
        facts.push({
          label: "Amount paid",
          value: formatCurrency(receiptAmount)
        });
      }
    }

    if (type === "statement") {
      facts.push({
        label: "Requested period",
        value: selectedRequest.statementWindow || "Selected months / semester / year"
      });
    }

    if (type === "refund") {
      facts.push({
        label: "Refund amount",
        value: formatCurrency(selectedRequest.refundAmount)
      });
    }

    return facts;
  }, [selectedRequest]);

  return (
    <main className="mvp-page reconciliation-page">
      <Helmet>
        <title>Reconciliation | Adboard</title>
      </Helmet>

      <div className="container">
        <PageHeader
          title="Reconciliation"
          subtitle="Central desk for receipt, refund, and statement requests with live account reconciliation."
        />

        {error ? <div className="recon-inline-alert warning">{error}</div> : null}

        <section className="mvp-section">
          <div className="recon-stat-grid">
            {cards.map((card) => (
              <StatCard
                key={`recon-kpi-slot-${card.slot}`}
                className={`recon-stat-card${openMenuSlot === card.slot ? " kpi-menu-open" : ""}`}
                title={card.label}
                value={card.value}
                icon={card.icon}
                loading={isLoading}
                headerAction={
                  <div className={`kpi-swap-menu${openMenuSlot === card.slot ? " is-open" : ""}`}>
                    <button
                      type="button"
                      className="kpi-swap-trigger"
                      aria-haspopup="menu"
                      aria-expanded={openMenuSlot === card.slot}
                      aria-controls={`recon-kpi-options-${card.slot}`}
                      aria-label={`Change KPI for card ${card.slot + 1}`}
                      title="Change metric"
                      onClick={(event) => {
                        event.stopPropagation();
                        setOpenMenuSlot((current) => (current === card.slot ? null : card.slot));
                      }}
                    >
                      <PiArrowsClockwise />
                    </button>
                    {openMenuSlot === card.slot ? (
                      <div
                        id={`recon-kpi-options-${card.slot}`}
                        className="kpi-swap-options"
                        role="menu"
                        aria-label="Reconciliation KPI options"
                      >
                        {card.options.map((option) => (
                          <button
                            key={option.id}
                            type="button"
                            className={`kpi-swap-option${option.id === card.id ? " is-active" : ""}`}
                            onClick={() => {
                              handleMetricSwap(card.slot, option.id);
                              setOpenMenuSlot(null);
                            }}
                          >
                            <span className="kpi-swap-option-icon">{option.icon}</span>
                            <span className="kpi-swap-option-text">{option.label}</span>
                          </button>
                        ))}
                      </div>
                    ) : null}
                  </div>
                }
              />
            ))}
          </div>
        </section>

        <section className="mvp-section recon-filter-section" aria-label="Reconciliation request filters">
          <div className="recon-filter-strip">
            <label className="recon-search-box">
              <PiMagnifyingGlass />
              <input
                type="search"
                placeholder="Search requests"
                value={requestSearch}
                onChange={(event) => setRequestSearch(event.target.value)}
              />
            </label>

            <select
              className="mvp-select recon-filter-select"
              value={requestStatusFilter}
              onChange={(event) => setRequestStatusFilter(event.target.value)}
            >
              <option value="all">All request status</option>
              <option value="request">Requests only</option>
              <option value="completed">Issued / approved</option>
              <option value="declined">Declined</option>
            </select>

            <select
              className="mvp-select recon-filter-select"
              value={requestLevelFilter}
              onChange={(event) => setRequestLevelFilter(event.target.value)}
            >
              <option value="all">All levels</option>
              {requestLevelOptions.map((level) => (
                <option key={level} value={level}>
                  {level}
                </option>
              ))}
            </select>
          </div>
        </section>

        {requestSections.map((section) => (
          <section key={section.id} className={`mvp-section recon-request-section recon-request-section-${section.id}`}>
            <div className="recon-request-lane-head">
              <div className="recon-request-lane-title">
                <span className="recon-request-lane-icon">{section.icon}</span>
                <div>
                  <h2>{section.title}</h2>
                </div>
              </div>

              <span className="recon-request-lane-count">
                {formatCount(section.items.length)} item{section.items.length === 1 ? "" : "s"}
              </span>
            </div>

            <div className="recon-request-lane-divider" aria-hidden="true" />

            <div
              className={`recon-request-lane-scroll${!isLoading && section.items.length === 0 ? " is-empty" : ""}`}
            >
              {isLoading ? (
                Array.from({ length: 3 }).map((_, index) => (
                  <article key={`${section.id}-skeleton-${index}`} className="recon-request-card is-skeleton" aria-hidden="true" />
                ))
              ) : section.items.length === 0 ? (
                <article className="recon-request-card recon-request-card-empty">
                  <strong>No {section.title.toLowerCase()} yet</strong>
                  <p>
                    {requestSearch || requestStatusFilter !== "all" || requestLevelFilter !== "all"
                      ? "No items in this section match the current search or filters."
                      : "Requests of this type will appear here once students submit them."}
                  </p>
                </article>
              ) : (
                section.items.map((item) => {
                  const itemStatus = requestItemStatus(item);

                  return (
                    <button
                      key={item.id || `${section.id}-${item.subject}-${item.createdAt}`}
                      type="button"
                      className={`recon-request-card recon-request-card-trigger recon-request-card-${itemStatus}`}
                      onClick={() => setSelectedRequest(item)}
                    >
                      <div className="recon-request-card-top">
                        <span className={`recon-request-status is-${itemStatus}`}>
                          {itemStatus === "approved" ? "Approved" : itemStatus === "issued" ? "Issued" : "Request"}
                        </span>
                        <time dateTime={item.createdAt || ""}>{formatDate(item.createdAt)}</time>
                      </div>

                      <h3>{item.subject || "Fee request"}</h3>

                      <div className="recon-request-card-meta">
                        <span>{item.sender || "Student"}</span>
                        <span>{item.studentLevel || item.level || "Level not set"}</span>
                      </div>
                    </button>
                  );
                })
              )}
            </div>
          </section>
        ))}
      </div>

      {selectedRequest ? (
        <div className="recon-modal-shell" role="dialog" aria-modal="true" onClick={closeRequestModal}>
          <div
            className={`recon-modal recon-modal-${selectedRequestVisualStatus}`}
            onClick={(event) => event.stopPropagation()}
          >
            <header className="recon-modal-header">
              <div className="recon-modal-header-main">
                <div className="recon-modal-topline">
                  <span className="recon-modal-kicker">{selectedRequest.category || "General"} request</span>
                </div>
                <h3>{selectedRequest.subject || "Fee request"}</h3>
              </div>
              <button
                type="button"
                className="recon-modal-close"
                aria-label="Close request details"
                onClick={closeRequestModal}
              >
                <PiX />
              </button>
            </header>

            <section className="recon-modal-summary" aria-label="Request metadata">
              {selectedRequestFacts.map((fact) => (
                <div key={fact.label} className="recon-modal-summary-item">
                  <span>{fact.label}</span>
                  <strong>{fact.value}</strong>
                </div>
              ))}
            </section>

            <section className="recon-modal-section recon-modal-copy">
              <span className="recon-modal-section-label">Request note</span>
              <p className="recon-modal-message">
                {selectedRequest.message || "No extra details provided for this request."}
              </p>
              {requestActionError ? (
                <p className="recon-modal-error">{requestActionError}</p>
              ) : null}
            </section>

            <footer className="recon-modal-footer">
              {requestActionConfig?.primary ? (
                <button
                  type="button"
                  className="btn btn-primary"
                  disabled={isRequestSaving}
                  onClick={() => updateRequestStatus(requestActionConfig.primary.nextStatus)}
                >
                  {isRequestSaving ? "Saving..." : requestActionConfig.primary.label}
                </button>
              ) : null}
              {requestActionConfig?.secondary ? (
                <button
                  type="button"
                  className="btn btn-outline danger"
                  disabled={isRequestSaving}
                  onClick={() => updateRequestStatus(requestActionConfig.secondary.nextStatus)}
                >
                  {isRequestSaving ? "Saving..." : requestActionConfig.secondary.label}
                </button>
              ) : null}
              {requestCompletionStateLabel ? (
                <span className={`recon-modal-footer-note is-${selectedRequestVisualStatus}`}>
                  {requestCompletionStateLabel}
                </span>
              ) : null}
              <button type="button" className="btn btn-outline" onClick={closeRequestModal}>
                Close
              </button>
            </footer>
          </div>
        </div>
      ) : null}
    </main>
  );
}
