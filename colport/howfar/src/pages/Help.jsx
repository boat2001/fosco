import { useEffect, useMemo, useState } from "react";
import { Helmet } from "react-helmet";
import { useNavigate } from "react-router-dom";
import {
  FaArrowRight,
  FaBell,
  FaBullhorn,
  FaCalendarAlt,
  FaCheckCircle,
  FaChevronDown,
  FaChevronUp,
  FaCreditCard,
  FaQuestionCircle,
  FaRegCircle,
  FaSearch,
  FaShieldAlt
} from "react-icons/fa";
import "./Help.css";

const PROGRESS_STORAGE_KEY = "howfar_help_center_step_progress";

const TOPIC_OPTIONS = [
  { id: "all", label: "All Topics" },
  { id: "payments", label: "Payments" },
  { id: "academics", label: "Academics" },
  { id: "announcements", label: "Announcements" },
  { id: "account", label: "Account & Security" }
];

const GUIDE_LIBRARY = [
  {
    id: "pay-fees-online",
    category: "payments",
    title: "Pay Fees Online",
    summary: "Use in-app checkout to pay quickly and track your verification status.",
    eta: "2-3 min",
    tip: "Use your own active mobile number or card details for fast confirmation.",
    actionLabel: "Open Pay Fees",
    actionPath: "/fees/pay",
    steps: [
      "Open My Fees and tap Pay fees.",
      "Choose your payment option and confirm the amount.",
      "Complete payment and wait for confirmation on the same page."
    ]
  },
  {
    id: "pay-physically",
    category: "payments",
    title: "Pay Physically At Bank",
    summary: "Submit your payment proof so the accounts team can verify and post it.",
    eta: "3-5 min",
    tip: "Ensure receipt reference and amount exactly match what you paid.",
    actionLabel: "Open My Fees",
    actionPath: "/fees",
    steps: [
      "Pay at the bank and keep a clear copy of your receipt.",
      "Open My Fees and select the physical payment option.",
      "Submit receipt details and monitor status under payment history."
    ]
  },
  {
    id: "track-academics",
    category: "academics",
    title: "Track Courses and Schedule",
    summary: "Check your timetable and upcoming academic activities in one place.",
    eta: "1-2 min",
    tip: "Review your schedule at the start of each week to avoid clashes.",
    actionLabel: "Open Academics",
    actionPath: "/academics",
    steps: [
      "Open Academics from the sidebar.",
      "Switch between your courses, timetable, and updates.",
      "Use reminders and notifications to stay ahead."
    ]
  },
  {
    id: "read-announcements",
    category: "announcements",
    title: "Read Announcements Properly",
    summary: "Catch urgent notices and keep track of what you have already read.",
    eta: "1 min",
    tip: "Open announcement details to see full context, deadlines, and attachments.",
    actionLabel: "Open Announcements",
    actionPath: "/announcements",
    steps: [
      "Open Announcements and review new posts first.",
      "Tap each item to read full details before acting.",
      "Check notifications if you missed any school-wide notice."
    ]
  },
  {
    id: "manage-notifications",
    category: "announcements",
    title: "Manage Notifications",
    summary: "Keep important alerts visible and mark completed items as read.",
    eta: "1-2 min",
    tip: "Unread notifications in your header should be treated as pending action.",
    actionLabel: "Open Notifications",
    actionPath: "/notifications",
    steps: [
      "Open Notifications from the header bell or sidebar.",
      "Review unread items first and open each modal detail.",
      "Mark resolved notifications as read to keep your list clean."
    ]
  },
  {
    id: "secure-account",
    category: "account",
    title: "Secure Your Account",
    summary: "Protect your account with strong credentials and regular password updates.",
    eta: "2 min",
    tip: "Use a unique password that you do not use on other apps.",
    actionLabel: "Open Settings",
    actionPath: "/settings",
    steps: [
      "Open Settings and review your security preferences.",
      "Update your password when you suspect unauthorized access.",
      "Sign out on shared devices after each session."
    ]
  }
];

const FAQ_LIBRARY = [
  {
    id: "faq-fees-posting-time",
    category: "payments",
    question: "How long does a fees payment take to reflect?",
    answer:
      "Online payments can reflect quickly, while some payments may wait for verification. You can track the latest state from My Fees and Notifications."
  },
  {
    id: "faq-wrong-payment-proof",
    category: "payments",
    question: "What if I uploaded the wrong payment proof?",
    answer:
      "Open My Fees and submit a correction request with the right receipt details. Include the exact amount, date, and reference to speed up review."
  },
  {
    id: "faq-announcement-missed",
    category: "announcements",
    question: "I missed an announcement. How do I find it?",
    answer:
      "Go to Announcements and sort by latest. You can also open Notifications to find recent announcement alerts and jump back to details."
  },
  {
    id: "faq-notification-sound",
    category: "announcements",
    question: "Why did I not hear a notification sound?",
    answer:
      "Check your device sound settings and browser notification permissions. Also verify that your in-app notification settings are enabled in Settings."
  },
  {
    id: "faq-academics-update",
    category: "academics",
    question: "How often is my timetable updated?",
    answer:
      "Timetable updates are synced from the school system. Refresh the page or use the sync control from the footer when you need the latest update."
  },
  {
    id: "faq-password-reset",
    category: "account",
    question: "I forgot my password. What should I do?",
    answer:
      "Enter your details on login and attempt password once. The forgot-password option appears, then you can reset with OTP verification."
  }
];

const QUICK_LINKS = [
  { id: "ql-fees", label: "Pay Fees", path: "/fees/pay", icon: FaCreditCard },
  { id: "ql-academics", label: "Academics", path: "/academics", icon: FaCalendarAlt },
  { id: "ql-announcements", label: "Announcements", path: "/announcements", icon: FaBullhorn },
  { id: "ql-notifications", label: "Notifications", path: "/notifications", icon: FaBell }
];

const readStoredProgress = () => {
  try {
    const raw = localStorage.getItem(PROGRESS_STORAGE_KEY);
    const parsed = raw ? JSON.parse(raw) : {};
    return parsed && typeof parsed === "object" ? parsed : {};
  } catch {
    return {};
  }
};

const getStepKey = (guideId, stepIndex) => `${guideId}:${stepIndex}`;

const GuideIcon = ({ category }) => {
  if (category === "payments") return <FaCreditCard />;
  if (category === "academics") return <FaCalendarAlt />;
  if (category === "announcements") return <FaBullhorn />;
  return <FaShieldAlt />;
};

export default function Help() {
  const navigate = useNavigate();
  const [searchValue, setSearchValue] = useState("");
  const [activeTopic, setActiveTopic] = useState("all");
  const [expandedGuideId, setExpandedGuideId] = useState(GUIDE_LIBRARY[0]?.id || "");
  const [expandedFaqId, setExpandedFaqId] = useState(FAQ_LIBRARY[0]?.id || "");
  const [stepProgress, setStepProgress] = useState(() => readStoredProgress());

  useEffect(() => {
    try {
      localStorage.setItem(PROGRESS_STORAGE_KEY, JSON.stringify(stepProgress));
    } catch {
      // ignore storage errors
    }
  }, [stepProgress]);

  const guideProgressMap = useMemo(() => {
    const next = {};
    GUIDE_LIBRARY.forEach((guide) => {
      const done = guide.steps.filter((_, stepIndex) => Boolean(stepProgress[getStepKey(guide.id, stepIndex)])).length;
      const total = guide.steps.length;
      next[guide.id] = {
        done,
        total,
        percent: total > 0 ? Math.round((done / total) * 100) : 0
      };
    });
    return next;
  }, [stepProgress]);

  const totalGuidesCompleted = useMemo(
    () =>
      Object.values(guideProgressMap).filter((item) => item.total > 0 && item.done === item.total).length,
    [guideProgressMap]
  );

  const totalStepsDone = useMemo(
    () => Object.values(guideProgressMap).reduce((sum, item) => sum + item.done, 0),
    [guideProgressMap]
  );

  const totalSteps = useMemo(
    () => GUIDE_LIBRARY.reduce((sum, guide) => sum + guide.steps.length, 0),
    []
  );

  const normalizedSearch = searchValue.trim().toLowerCase();

  const filteredGuides = useMemo(
    () =>
      GUIDE_LIBRARY.filter((guide) => {
        if (activeTopic !== "all" && guide.category !== activeTopic) return false;
        if (!normalizedSearch) return true;

        const searchable = [
          guide.title,
          guide.summary,
          guide.tip,
          guide.steps.join(" ")
        ]
          .join(" ")
          .toLowerCase();

        return searchable.includes(normalizedSearch);
      }),
    [activeTopic, normalizedSearch]
  );

  const filteredFaqs = useMemo(
    () =>
      FAQ_LIBRARY.filter((item) => {
        if (activeTopic !== "all" && item.category !== activeTopic) return false;
        if (!normalizedSearch) return true;
        return `${item.question} ${item.answer}`.toLowerCase().includes(normalizedSearch);
      }),
    [activeTopic, normalizedSearch]
  );

  const handleStepToggle = (guideId, stepIndex) => {
    const key = getStepKey(guideId, stepIndex);
    setStepProgress((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  const clearProgress = () => {
    setStepProgress({});
  };

  return (
    <main className="main help-center-page">
      <Helmet>
        <title>Help Center | Howfar</title>
      </Helmet>

      <section className="help-center-hero">
        <div className="help-center-hero-main">
          <h1 className="page-head">Student Help Center</h1>
          <p>
            Clear, guided support for payments, academics, announcements, and account setup.
            Search a topic and follow each checklist step.
          </p>
        </div>
        <div className="help-center-hero-stats">
          <div className="stat-card">
            <span>Guides completed</span>
            <strong>{totalGuidesCompleted}/{GUIDE_LIBRARY.length}</strong>
          </div>
          <div className="stat-card">
            <span>Steps done</span>
            <strong>{totalStepsDone}/{totalSteps}</strong>
          </div>
        </div>
      </section>

      <section className="help-center-toolbar" aria-label="Help filters">
        <label className="help-center-search" htmlFor="help-search">
          <FaSearch />
          <input
            id="help-search"
            type="search"
            value={searchValue}
            onChange={(event) => setSearchValue(event.target.value)}
            placeholder="Search guides and FAQs"
          />
        </label>

        <div className="help-center-topics">
          {TOPIC_OPTIONS.map((topic) => (
            <button
              key={topic.id}
              type="button"
              className={`topic-pill ${activeTopic === topic.id ? "active" : ""}`}
              onClick={() => setActiveTopic(topic.id)}
            >
              {topic.label}
            </button>
          ))}
        </div>
      </section>

      <section className="help-center-shortcuts" aria-label="Quick links">
        {QUICK_LINKS.map((item) => {
          const Icon = item.icon;
          return (
            <button
              key={item.id}
              type="button"
              className="shortcut-card"
              onClick={() => navigate(item.path)}
            >
              <span className="shortcut-icon"><Icon /></span>
              <span className="shortcut-label">{item.label}</span>
              <FaArrowRight className="shortcut-arrow" />
            </button>
          );
        })}
      </section>

      <section className="help-center-grid">
        <section className="help-panel" aria-labelledby="interactive-guides">
          <div className="help-panel-head">
            <div>
              <h2 id="interactive-guides">Interactive Guides</h2>
              <p>Follow each step and tick completed items as you go.</p>
            </div>
            <button type="button" className="clear-progress-btn" onClick={clearProgress}>
              Reset progress
            </button>
          </div>

          {filteredGuides.length === 0 ? (
            <div className="help-empty">
              <FaQuestionCircle />
              <p>No guide matches your current search or topic.</p>
            </div>
          ) : (
            <div className="guide-list">
              {filteredGuides.map((guide) => {
                const isExpanded = expandedGuideId === guide.id;
                const progress = guideProgressMap[guide.id] || { done: 0, total: guide.steps.length, percent: 0 };
                return (
                  <article key={guide.id} className={`guide-card ${isExpanded ? "expanded" : ""}`}>
                    <button
                      type="button"
                      className="guide-card-head"
                      onClick={() => setExpandedGuideId(isExpanded ? "" : guide.id)}
                      aria-expanded={isExpanded}
                    >
                      <span className="guide-icon">
                        <GuideIcon category={guide.category} />
                      </span>
                      <span className="guide-title-wrap">
                        <strong>{guide.title}</strong>
                        <small>{guide.summary}</small>
                      </span>
                      <span className="guide-meta">
                        <span className="guide-eta">{guide.eta}</span>
                        {isExpanded ? <FaChevronUp /> : <FaChevronDown />}
                      </span>
                    </button>

                    <div className="guide-progress-row" aria-label={`${guide.title} progress`}>
                      <div className="guide-progress-track">
                        <span style={{ width: `${progress.percent}%` }} />
                      </div>
                      <span className="guide-progress-text">
                        {progress.done}/{progress.total} steps
                      </span>
                    </div>

                    {isExpanded && (
                      <div className="guide-body">
                        <ul className="guide-steps">
                          {guide.steps.map((step, stepIndex) => {
                            const key = getStepKey(guide.id, stepIndex);
                            const checked = Boolean(stepProgress[key]);
                            return (
                              <li key={key}>
                                <button
                                  type="button"
                                  className={`step-check ${checked ? "checked" : ""}`}
                                  onClick={() => handleStepToggle(guide.id, stepIndex)}
                                  aria-pressed={checked}
                                  aria-label={checked ? "Mark step as not done" : "Mark step as done"}
                                >
                                  {checked ? <FaCheckCircle /> : <FaRegCircle />}
                                </button>
                                <span>{step}</span>
                              </li>
                            );
                          })}
                        </ul>

                        <p className="guide-tip"><strong>Tip:</strong> {guide.tip}</p>

                        <button
                          type="button"
                          className="guide-action-btn"
                          onClick={() => navigate(guide.actionPath)}
                        >
                          {guide.actionLabel}
                          <FaArrowRight />
                        </button>
                      </div>
                    )}
                  </article>
                );
              })}
            </div>
          )}
        </section>

        <section className="help-panel faq-panel" aria-labelledby="faq-title">
          <div className="help-panel-head">
            <div>
              <h2 id="faq-title">FAQs</h2>
              <p>Quick answers to common student questions.</p>
            </div>
          </div>

          {filteredFaqs.length === 0 ? (
            <div className="help-empty">
              <FaQuestionCircle />
              <p>No FAQ matches your current search or topic.</p>
            </div>
          ) : (
            <div className="faq-list">
              {filteredFaqs.map((faq) => {
                const isOpen = expandedFaqId === faq.id;
                return (
                  <article key={faq.id} className={`faq-item ${isOpen ? "open" : ""}`}>
                    <button
                      type="button"
                      className="faq-question"
                      onClick={() => setExpandedFaqId(isOpen ? "" : faq.id)}
                      aria-expanded={isOpen}
                    >
                      <span>{faq.question}</span>
                      {isOpen ? <FaChevronUp /> : <FaChevronDown />}
                    </button>
                    {isOpen && <p className="faq-answer">{faq.answer}</p>}
                  </article>
                );
              })}
            </div>
          )}
        </section>
      </section>
    </main>
  );
}
