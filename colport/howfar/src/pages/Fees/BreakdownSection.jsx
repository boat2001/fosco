import { 
  PiBookOpen,
  PiGraduationCap,
  PiBuilding,
  PiFirstAidKit,
  PiUsers,
  PiComputerTower,
  PiListChecks
} from "react-icons/pi";

export default function BreakdownSection({ breakdownData }) {
  const feeCategories = [
    { icon: <PiBookOpen />, name: "Tuition Fees", amount: breakdownData.tuition },
    { icon: <PiGraduationCap />, name: "Academic Services", amount: breakdownData.academicServices },
    { icon: <PiBuilding />, name: "Accommodation", amount: breakdownData.accommodation },
    { icon: <PiFirstAidKit />, name: "Medical Fees", amount: breakdownData.medical },
    { icon: <PiUsers />, name: "Student Union", amount: breakdownData.studentUnion },
    { icon: <PiComputerTower />, name: "ICT Facilities", amount: breakdownData.ict },
    { icon: <PiListChecks />, name: "Examination Fees", amount: breakdownData.examination }
  ];

  const total = feeCategories.reduce((sum, item) => sum + item.amount, 0);

  return (
    <div className="fees-breakdown">
      <div className="section-header">
        <div className="section-title">
          <PiListChecks className="section-icon" />
          <h2>Fees Breakdown</h2>
        </div>
        <span className="section-subtitle">Academic Year 2024/2025</span>
      </div>
      
      <div className="breakdown-list">
        {feeCategories.map((category, index) => (
          <div key={index} className="breakdown-item">
            <div className="item-label">
              <span className="item-icon">{category.icon}</span>
              <span className="item-name">{category.name}</span>
            </div>
            <span className="item-amount">₵{category.amount.toLocaleString()}</span>
          </div>
        ))}
      </div>
      
      <div className="breakdown-total">
        <span className="total-label">Total Fees</span>
        <span className="total-amount">₵{total.toLocaleString()}</span>
      </div>
    </div>
  );
}
