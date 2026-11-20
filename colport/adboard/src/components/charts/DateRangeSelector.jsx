// /src/components/charts/DateRangeSelector.jsx
import { useState } from 'react';
import { 
  PiCalendar, 
  PiCalendarBlank, 
  PiChartLine, 
  PiChartBar,
  PiCaretLeft,
  PiCaretRight
} from "react-icons/pi";

export default function DateRangeSelector({ 
  selectedRange, 
  onRangeChange,
  onCustomDateSelect
}) {
  const [showCustomPicker, setShowCustomPicker] = useState(false);
  const [customStartDate, setCustomStartDate] = useState('');
  const [customEndDate, setCustomEndDate] = useState('');

  const predefinedRanges = [
    { id: 'today', label: 'Today', days: 1 },
    { id: 'week', label: 'This Week', days: 7 },
    { id: 'month', label: 'This Month', days: 30 },
    { id: 'semester', label: 'This Semester', days: 120 },
    { id: 'year', label: 'This Year', days: 365 }
  ];

  const handleCustomDateSubmit = () => {
    if (customStartDate && customEndDate) {
      onCustomDateSelect({
        start: customStartDate,
        end: customEndDate
      });
      setShowCustomPicker(false);
    }
  };

  const handlePresetSelect = (rangeId) => {
    onRangeChange(rangeId);
  };

  const formatDate = (dateString) => {
    if (!dateString) return '';
    const date = new Date(dateString);
    return date.toLocaleDateString('en-GH', { 
      day: '2-digit', 
      month: 'short', 
      year: 'numeric' 
    });
  };

  return (
    <div className="date-range-selector">
      <div className="selector-header">
        <div className="selector-title">
          <PiCalendar />
          <span>Date Range</span>
        </div>
        <button 
          className="btn btn-sm btn-outline"
          onClick={() => setShowCustomPicker(!showCustomPicker)}
        >
          {showCustomPicker ? 'Hide Picker' : 'Custom Range'}
        </button>
      </div>

      {/* Preset Buttons */}
      <div className="preset-buttons">
        {predefinedRanges.map((range) => (
          <button
            key={range.id}
            className={`preset-btn ${selectedRange === range.id ? 'active' : ''}`}
            onClick={() => handlePresetSelect(range.id)}
          >
            {range.label}
          </button>
        ))}
      </div>

      {/* Custom Date Picker */}
      {showCustomPicker && (
        <div className="custom-picker">
          <div className="picker-inputs">
            <div className="input-group">
              <label>From</label>
              <input
                type="date"
                value={customStartDate}
                onChange={(e) => setCustomStartDate(e.target.value)}
                max={customEndDate || new Date().toISOString().split('T')[0]}
              />
            </div>
            <div className="input-group">
              <label>To</label>
              <input
                type="date"
                value={customEndDate}
                onChange={(e) => setCustomEndDate(e.target.value)}
                min={customStartDate}
                max={new Date().toISOString().split('T')[0]}
              />
            </div>
          </div>
          <button 
            className="btn btn-sm btn-primary"
            onClick={handleCustomDateSubmit}
            disabled={!customStartDate || !customEndDate}
          >
            Apply Custom Range
          </button>
        </div>
      )}

      {/* Quick Navigation */}
      <div className="quick-nav">
        <button className="nav-btn">
          <PiCaretLeft /> Previous
        </button>
        <span className="current-range">
          {selectedRange === 'custom' 
            ? `${formatDate(customStartDate)} - ${formatDate(customEndDate)}`
            : predefinedRanges.find(r => r.id === selectedRange)?.label || 'Select Range'
          }
        </span>
        <button className="nav-btn">
          Next <PiCaretRight />
        </button>
      </div>
    </div>
  );
}
