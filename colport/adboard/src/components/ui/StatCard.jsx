// /src/components/ui/StatCard.jsx - UPDATED
import { useState } from 'react';
import { PiTrendUp, PiTrendDown, PiCalendar, PiCalendarBlank } from "react-icons/pi";
import "./StatCard.css";

export default function StatCard({ 
  title, 
  value, 
  trend, 
  trendValue, 
  icon,
  headerAction,
  details,
  thisYearValue,
  lastYearValue,
  loading = false,
  className = ""
}) {
  const [showThisYear, setShowThisYear] = useState(true);
  const hasYearComparison = thisYearValue != null && lastYearValue != null;
  
  const toggleYear = () => {
    setShowThisYear(!showThisYear);
  };

  return (
    <div className={`stat-card ${className}`.trim()}>
      <div className="stat-card-header">
        <h3 className="stat-card-title">{title}</h3>
        <div className="stat-card-header-right">
          {icon && <div className="stat-card-icon">{icon}</div>}
          {hasYearComparison && (
            <button 
              className="year-toggle" 
              onClick={toggleYear}
              title={`Show ${showThisYear ? 'last year' : 'this year'} data`}
            >
              {showThisYear ? <PiCalendar /> : <PiCalendarBlank />}
              <span>{showThisYear ? 'This Year' : 'Last Year'}</span>
            </button>
          )}
        </div>
      </div>
      
      {loading ? (
        <div className="stat-card-loading">
          <div className="loading-shimmer"></div>
        </div>
      ) : (
        <>
          <div className="stat-card-value">
            <span className="stat-card-value-text">
              {hasYearComparison && !showThisYear ? lastYearValue : value}
            </span>
            {headerAction ? (
              <div className="stat-card-value-action">{headerAction}</div>
            ) : null}
          </div>

          {details ? <div className="stat-card-details">{details}</div> : null}
          
          {hasYearComparison && (
            <div className="year-comparison">
              <span className="comparison-label">
                {showThisYear ? 'This Year' : 'Last Year'}
              </span>
              {trend && (
                <div className={`stat-card-trend ${trend}`}>
                  {trend === "up" ? <PiTrendUp /> : <PiTrendDown />}
                  <span>{trendValue}</span>
                </div>
              )}
            </div>
          )}
          
          {/* {(thisYearValue && lastYearValue) && (
            <div className="year-legend">
              <div className="legend-item">
                <span className="legend-dot this-year"></span>
                <span>This Year</span>
              </div>
              <div className="legend-item">
                <span className="legend-dot last-year"></span>
                <span>Last Year</span>
              </div>
            </div>
          )} */}
        </>
      )}
    </div>
  );
}
