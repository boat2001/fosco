import { useState, useEffect } from "react";
import { createPortal } from "react-dom";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../../lib/AuthContext";
import { useData } from "../../lib/DataContext";
import { FaSync, FaQuestionCircle, FaBell, FaShieldAlt, FaTimes } from "react-icons/fa";
import "./Footer.css";

const POLICY_CONTENT = {
  privacy: {
    title: "Privacy Notice",
    subtitle: "Howfar handles student data with role-based access controls and secure processing.",
    lastUpdated: "Last updated: February 20, 2026",
    sections: [
      {
        heading: "What information is used",
        items: [
          "Account profile details and school identifiers needed for your student record.",
          "Fees and transaction updates required for payment tracking and verification.",
          "Academic and communication records such as announcements and notifications."
        ]
      },
      {
        heading: "Why it is used",
        items: [
          "To provide your dashboard, fees, academics, and school communication services.",
          "To protect account security and detect suspicious sign-in or payment activity.",
          "To support compliance, reconciliation, and audit responsibilities for your institution."
        ]
      },
      {
        heading: "Your controls",
        items: [
          "You can update personal preferences in Settings.",
          "You can request support when account or payment records need correction.",
          "Use strong passwords and sign out on shared devices for extra safety."
        ]
      }
    ]
  },
  terms: {
    title: "Terms of Use",
    subtitle: "Using Howfar means agreeing to responsible use of school systems and data.",
    lastUpdated: "Last updated: February 20, 2026",
    sections: [
      {
        heading: "Account responsibilities",
        items: [
          "Keep your login credentials private and do not share access with others.",
          "Use accurate information when submitting payments or academic requests.",
          "You are responsible for activity performed through your account."
        ]
      },
      {
        heading: "Payments and records",
        items: [
          "Payment status can be pending until verification is completed.",
          "Submitting false payment proof may lead to account restrictions.",
          "Official school records remain the source of truth for posted transactions."
        ]
      },
      {
        heading: "Platform conduct",
        items: [
          "Use announcements, notifications, and communication tools respectfully.",
          "Do not attempt unauthorized access, tampering, or misuse of services.",
          "Platform features may change as college policies and operations evolve."
        ]
      }
    ]
  }
};

const Footer = () => {
  const navigate = useNavigate();
  const { user } = useAuth();
  const { syncData, collegeInfo } = useData();
  const currentYear = new Date().getFullYear();

  const [isOnline, setIsOnline] = useState(navigator.onLine);
  const [isSyncing, setIsSyncing] = useState(false);
  const [activePolicy, setActivePolicy] = useState(null);

  useEffect(() => {
    const handleOnline = () => setIsOnline(true);
    const handleOffline = () => setIsOnline(false);

    window.addEventListener("online", handleOnline);
    window.addEventListener("offline", handleOffline);

    return () => {
      window.removeEventListener("online", handleOnline);
      window.removeEventListener("offline", handleOffline);
    };
  }, []);

  useEffect(() => {
    if (!activePolicy) return undefined;

    const previousOverflow = document.body.style.overflow;
    const handleKeydown = (event) => {
      if (event.key === "Escape") setActivePolicy(null);
    };

    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", handleKeydown);

    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener("keydown", handleKeydown);
    };
  }, [activePolicy]);

  const handleManualSync = async () => {
    if (isSyncing) return;

    setIsSyncing(true);
    try {
      await syncData();
    } catch (error) {
      console.error("Sync failed:", error);
    } finally {
      setIsSyncing(false);
    }
  };

  const handleQuickAction = (action) => {
    switch (action) {
      case "sync":
        handleManualSync();
        break;
      case "help":
        navigate("/help");
        break;
      case "settings":
        navigate("/settings");
        break;
      case "notifications":
        navigate("/notifications");
        break;
      default:
        break;
    }
  };

  const openHelpFromPolicy = () => {
    setActivePolicy(null);
    navigate("/help");
  };

  const getConnectionStatus = () => {
    if (!isOnline) return { text: "Offline", dotClass: "offline" };
    if (isSyncing) return { text: "Syncing...", dotClass: "sync" };
    return { text: "Online", dotClass: "" };
  };

  const connectionStatus = getConnectionStatus();
  const policyInfo = activePolicy ? POLICY_CONTENT[activePolicy] : null;
  const collegeName =
    collegeInfo?.shortName ||
    collegeInfo?.name ||
    user?.college?.shortName ||
    user?.college?.name ||
    user?.collegeName ||
    "College";

  const normalizeExternalUrl = (value) => {
    const raw = String(value || "").trim();
    if (!raw) return "";
    if (/^https?:\/\//i.test(raw)) return raw;
    return `https://${raw}`;
  };

  const deriveDomainWebsite = (...emails) => {
    const source = emails.find((email) => String(email || "").includes("@"));
    if (!source) return "";
    const domain = String(source).split("@")[1]?.trim();
    if (!domain) return "";
    return normalizeExternalUrl(domain);
  };

  const collegeWebsite = normalizeExternalUrl(
    collegeInfo?.website ||
      collegeInfo?.site ||
      collegeInfo?.settings?.website ||
      collegeInfo?.settings?.officialWebsite ||
      collegeInfo?.settings?.websiteUrl ||
      user?.college?.website ||
      user?.college?.settings?.website ||
      deriveDomainWebsite(collegeInfo?.contactEmail, user?.college?.contactEmail)
  );

  return (
    <>
      <footer className="footer" role="contentinfo">
        <div className="footer-content">
          <div className="footer-left">
            <div className="app-info">
              <div className="app-logo">
                <img
                  src="/howfar/howfar-logo-nobg.png"
                  alt="Howfar"
                  className="footer-logo-image"
                />
                <h3 className="footer-logo-text">Howfar</h3>
              </div>
              <span className="app-version">v1.0</span>
            </div>

            <div className="status-indicator">
              <span className={`status-dot ${connectionStatus.dotClass}`}></span>
              <span>{connectionStatus.text}</span>
            </div>
          </div>

          <div className="footer-center">
            <div className="quick-actions">
              <button
                className="quick-action-btn"
                onClick={() => handleQuickAction("sync")}
                title="Sync data"
                disabled={isSyncing || !isOnline}
                aria-label="Sync data"
              >
                <FaSync className={isSyncing ? "loading" : ""} />
              </button>

              <button
                className="quick-action-btn"
                onClick={() => handleQuickAction("notifications")}
                title="Notifications"
                aria-label="View notifications"
              >
                <FaBell />
              </button>

              <button
                className="quick-action-btn"
                onClick={() => handleQuickAction("help")}
                title="Help"
                aria-label="Get help"
              >
                <FaQuestionCircle />
              </button>
            </div>

            <ul className="footer-links">
              <li>
                <a
                  href="/settings"
                  className="footer-link"
                  onClick={(e) => {
                    e.preventDefault();
                    navigate("/settings");
                  }}
                >
                  Settings
                </a>
              </li>

              {collegeWebsite && (
                <li>
                  <a
                    href={collegeWebsite}
                    className="footer-link footer-link-external"
                    target="_blank"
                    rel="noreferrer"
                    title={`${collegeName} official website`}
                  >
                    Official College Website
                  </a>
                </li>
              )}

              <li>
                <a
                  href="/privacy"
                  className="footer-link"
                  onClick={(e) => {
                    e.preventDefault();
                    setActivePolicy("privacy");
                  }}
                >
                  Privacy
                </a>
              </li>

              <li>
                <a
                  href="/terms"
                  className="footer-link"
                  onClick={(e) => {
                    e.preventDefault();
                    setActivePolicy("terms");
                  }}
                >
                  Terms
                </a>
              </li>

              {user?.activeRole === "admin" && (
                <li>
                  <a
                    href="/admin"
                    className="footer-link"
                    onClick={(e) => {
                      e.preventDefault();
                      navigate("/admin");
                    }}
                  >
                    Admin
                  </a>
                </li>
              )}
            </ul>
          </div>

          <span className="footer-copy">
            © {currentYear}{" "}
            <a
              href="https://colportsystems.com"
              target="_blank"
              rel="noreferrer"
              className="footer-copy-link"
              title="Visit Colport Systems website"
            >
              Colport Systems Ltd
            </a>
          </span>
        </div>
      </footer>

      {policyInfo && typeof document !== "undefined" &&
        createPortal(
          <div className="footer-policy-overlay" onClick={() => setActivePolicy(null)}>
            <section
              className="footer-policy-modal"
              role="dialog"
              aria-modal="true"
              aria-labelledby="footer-policy-title"
              onClick={(event) => event.stopPropagation()}
            >
              <header className="footer-policy-header">
                <div className="footer-policy-header-text">
                  <span className="footer-policy-kicker">
                    <FaShieldAlt />
                    Student Policy
                  </span>
                  <h3 id="footer-policy-title">{policyInfo.title}</h3>
                  <p>{policyInfo.subtitle}</p>
                </div>
                <button
                  type="button"
                  className="footer-policy-close"
                  onClick={() => setActivePolicy(null)}
                  aria-label={`Close ${activePolicy} details`}
                >
                  <FaTimes />
                </button>
              </header>

              <div className="footer-policy-meta">{policyInfo.lastUpdated}</div>

              <div className="footer-policy-body">
                {policyInfo.sections.map((section) => (
                  <article key={section.heading} className="footer-policy-section">
                    <h4>{section.heading}</h4>
                    <ul>
                      {section.items.map((item) => (
                        <li key={item}>{item}</li>
                      ))}
                    </ul>
                  </article>
                ))}
              </div>

              <footer className="footer-policy-actions">
                <button
                  type="button"
                  className="footer-policy-btn footer-policy-btn-secondary"
                  onClick={openHelpFromPolicy}
                >
                  Open Help
                </button>
                <button
                  type="button"
                  className="footer-policy-btn footer-policy-btn-primary"
                  onClick={() => setActivePolicy(null)}
                >
                  I Understand
                </button>
              </footer>
            </section>
          </div>,
          document.body
        )}
    </>
  );
};

export default Footer;

