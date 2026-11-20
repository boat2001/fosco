// /src/components/charts/ChartFilters.jsx
import { 
  PiUsers, 
  PiBuildings, 
  PiGraduationCap,
  PiGenderMale,
  PiGenderFemale,
  PiChartPieSlice
} from "react-icons/pi";

export default function ChartFilters({ 
  selectedGroup, 
  onGroupChange,
  selectedFilter,
  onFilterChange,
  primaryCategory,
  secondaryCategory,
  onPrimaryChange,
  onSecondaryChange,
  onApplyFilters
}) {
  const isAnalytics = primaryCategory !== undefined || secondaryCategory !== undefined;
  const groupValue = isAnalytics ? (primaryCategory || 'all') : (selectedGroup || 'payment-status');
  const filterValue = isAnalytics ? (secondaryCategory || 'all') : (selectedFilter || 'all');
  const handleGroup = isAnalytics ? (onPrimaryChange || (() => {})) : (onGroupChange || (() => {}));
  const handleFilter = isAnalytics ? (onSecondaryChange || (() => {})) : (onFilterChange || (() => {}));

  const groups = [
    { id: 'payment-status', label: 'Payment Status', icon: <PiChartPieSlice /> },
    { id: 'gender', label: 'By Gender', icon: <PiUsers /> },
    { id: 'level', label: 'By Level', icon: <PiGraduationCap /> },
    { id: 'hall', label: 'By Hall', icon: <PiBuildings /> }
  ];

  const analyticsGroups = [
    { id: 'all', label: 'All Students', icon: <PiUsers /> },
    { id: 'level', label: 'By Level', icon: <PiGraduationCap /> },
    { id: 'hall', label: 'By Hall', icon: <PiBuildings /> },
    { id: 'gender', label: 'By Gender', icon: <PiGenderMale /> }
  ];

  const filters = {
    'payment-status': [
      { id: 'all', label: 'All Students' },
      { id: 'fully-paid', label: 'Fully Paid' },
      { id: 'more-than-half', label: 'More Than Half' },
      { id: 'initiated', label: 'Initiated Payment' },
      { id: 'no-payment', label: 'No Payment' }
    ],
    'gender': [
      { id: 'all', label: 'All Genders' },
      { id: 'male', label: 'Male', icon: <PiGenderMale /> },
      { id: 'female', label: 'Female', icon: <PiGenderFemale /> }
    ],
    'level': [
      { id: 'all', label: 'All Levels' },
      { id: '100', label: 'Level 100' },
      { id: '200', label: 'Level 200' },
      { id: '300', label: 'Level 300' },
      { id: '400', label: 'Level 400' }
    ],
    'hall': [
      { id: 'all',     label: 'All Halls' },
      { id: 'aboabo',  label: 'Aboabo' },
      { id: 'essah',   label: 'Essah' },
      { id: 'obiri',   label: 'Obiri' },
      { id: 'quayson', label: 'Quayson' }
    ]
  };

  const analyticsFilters = [
    { id: 'all', label: 'All Payment Levels' },
    { id: 'fully-paid', label: 'Fully Paid' },
    { id: 'more-than-half', label: 'More Than Half' },
    { id: 'initiated', label: 'Initiated Payment' },
    { id: 'no-payment', label: 'No Payment' }
  ];

  const groupOptions = isAnalytics ? analyticsGroups : groups;
  const filterOptions = isAnalytics ? analyticsFilters : (filters[groupValue] || []);

  return (
    <div className="chart-filters">
      <div className="filter-section">
        <h4 className="filter-title">Group By</h4>
        <div className="group-buttons">
          {groupOptions.map((group) => (
            <button
              key={group.id}
              className={`group-btn ${groupValue === group.id ? 'active' : ''}`}
              onClick={() => handleGroup(group.id)}
            >
              <span className="group-icon">{group.icon}</span>
              <span className="group-label">{group.label}</span>
            </button>
          ))}
        </div>
      </div>

      <div className="filter-section">
        <h4 className="filter-title">Filter By</h4>
        <div className="filter-buttons">
          {filterOptions.map((filter) => (
            <button
              key={filter.id}
              className={`filter-btn ${filterValue === filter.id ? 'active' : ''}`}
              onClick={() => handleFilter(filter.id)}
            >
              {filter.icon && <span className="filter-icon">{filter.icon}</span>}
              {filter.label}
            </button>
          ))}
        </div>
      </div>

      {onApplyFilters && (
        <div className="chart-filters-actions">
          <button className="btn btn-sm btn-outline" onClick={onApplyFilters}>
            Apply Filters
          </button>
        </div>
      )}
    </div>
  );
}
