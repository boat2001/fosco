import { useEffect, useRef } from "react";
import { PiListMagnifyingGlass } from "react-icons/pi";

const DEFAULT_IDENTITY_OPTIONS = [
  { id: "all", label: "All" },
  { id: "student", label: "Students" },
  { id: "lecturer", label: "Lecturers" },
  { id: "admin", label: "Admins" }
];

export default function SearchSection({
  searchQuery,
  onSearch,
  onSearchFocus,
  showFilters = true,
  dismissOnOutsideClick = false,
  onRequestHide,
  identityFilter,
  onIdentityChange,
  identityOptions = DEFAULT_IDENTITY_OPTIONS,
  hallFilter,
  onHallChange,
  hallOptions,
  courseFilter,
  onCourseChange,
  courseOptions,
  levelFilter,
  onLevelChange,
  levelOptions,
  filtersTitle = "Filters"
}) {
  const searchContainerRef = useRef(null);

  useEffect(() => {
    if (!dismissOnOutsideClick || !showFilters) return undefined;

    const handlePointerDown = (event) => {
      if (!searchContainerRef.current) return;
      if (searchContainerRef.current.contains(event.target)) return;
      onRequestHide?.();
    };

    document.addEventListener("pointerdown", handlePointerDown);
    return () => document.removeEventListener("pointerdown", handlePointerDown);
  }, [dismissOnOutsideClick, onRequestHide, showFilters]);

  return (
    <div className="search-section" ref={searchContainerRef}>
      <div className="search-box">
        <PiListMagnifyingGlass className="search-icon" />
        <input
          type="text"
          className="search-input"
          placeholder="Search by name..."
          value={searchQuery}
          onFocus={onSearchFocus}
          onClick={onSearchFocus}
          onChange={(event) => onSearch(event.target.value)}
        />
      </div>

      <div className={`filters-container ${showFilters ? "open" : "collapsed"}`}>
        <span className="filters-title">{filtersTitle}</span>

        <div className="filters-grid">
          <label className="advanced-filter">
            <span>Identity</span>
            <select value={identityFilter} onChange={(event) => onIdentityChange(event.target.value)}>
              {identityOptions.map((item) => (
                <option key={item.id} value={item.id}>
                  {item.label}
                </option>
              ))}
            </select>
          </label>

          <label className="advanced-filter">
            <span>Hall</span>
            <select value={hallFilter} onChange={(event) => onHallChange(event.target.value)}>
              {hallOptions.map((item) => (
                <option key={item.value} value={item.value}>
                  {item.label}
                </option>
              ))}
            </select>
          </label>

          <label className="advanced-filter">
            <span>Course</span>
            <select value={courseFilter} onChange={(event) => onCourseChange(event.target.value)}>
              {courseOptions.map((item) => (
                <option key={item.value} value={item.value}>
                  {item.label}
                </option>
              ))}
            </select>
          </label>

          <label className="advanced-filter">
            <span>Level</span>
            <select value={levelFilter} onChange={(event) => onLevelChange(event.target.value)}>
              {levelOptions.map((item) => (
                <option key={item.value} value={item.value}>
                  {item.label}
                </option>
              ))}
            </select>
          </label>
        </div>
      </div>
    </div>
  );
}
