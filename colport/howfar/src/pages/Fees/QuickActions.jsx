import {
  PiCreditCard,
  PiReceipt,
  PiClockCounterClockwise,
  PiDownloadSimple
} from "react-icons/pi";

export default function QuickActions({ onMakePayment, onViewSchedule, onViewHistory, onRequestStatement }) {
  const actions = [
    {
      icon: <PiCreditCard />,
      title: "Make Payment",
      description: "Pay fees online securely",
      onClick: onMakePayment,
      color: "var(--primary-color)"
    },
    {
      icon: <PiReceipt />,
      title: "Payment Schedule",
      description: "View upcoming payment dates",
      onClick: onViewSchedule,
      color: "var(--info-color)"
    },
    {
      icon: <PiClockCounterClockwise />,
      title: "Payment History",
      description: "View all past transactions",
      onClick: onViewHistory,
      color: "var(--warning-color)"
    },
    {
      icon: <PiDownloadSimple />,
      title: "Download Statement",
      description: "Get official fee statement",
      onClick: onRequestStatement,
      color: "var(--success-color)"
    }
  ];

  return (
    <div className="quick-actions">
      {actions.map((action, index) => (
        <div
          key={index}
          className="action-card"
          onClick={action.onClick}
          style={{ borderTopColor: action.color }}
        >
          <div className="action-icon" style={{ color: action.color }}>
            {action.icon}
          </div>
          <h3 className="action-title">{action.title}</h3>
          <p className="action-description">{action.description}</p>
        </div>
      ))}
    </div>
  );
}
