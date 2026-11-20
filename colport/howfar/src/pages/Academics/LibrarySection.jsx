import { 
  PiBookOpen,
  PiBooks,
  PiDownload,
  PiEye,
  PiPlus
} from "react-icons/pi";
import { useState } from "react";
import EmptyState from "../../components/ui/EmptyState";
import Skeleton from "../../components/ui/Skeleton";

export default function LibrarySection({ stats, materials = [], isLoading, onRequestMaterial }) {
  const libraryMaterials = materials;
  const hasStats = stats && Object.keys(stats).length > 0;
  const hasMaterials = libraryMaterials.length > 0;
  const [isCollapsed, setIsCollapsed] = useState(false);
  const [searchTerm, setSearchTerm] = useState("");
  const totalResources = libraryMaterials.reduce(
    (count, category) => count + (category.materials?.length || 0),
    0
  );

  const handleMaterialAction = (material, action = "view") => {
    if (!material) return;
    const url = material.url || material.link || material.href;
    if (!url || url === "#") {
      alert("Resource link is not available yet.");
      return;
    }
    if (action === "download") {
      const link = document.createElement("a");
      link.href = url;
      link.download = material.name ? `${material.name}.pdf` : "resource";
      document.body.appendChild(link);
      link.click();
      link.remove();
      return;
    }
    window.open(url, "_blank", "noopener,noreferrer");
  };

  const filteredMaterials = searchTerm
    ? libraryMaterials.map((category) => ({
        ...category,
        materials: category.materials?.filter((item) =>
          item.name?.toLowerCase().includes(searchTerm.toLowerCase())
        )
      })).filter((category) => category.materials?.length)
    : libraryMaterials;

  return (
    <div className="library-section container">
      <div
        className="container-head btn-library collapsible-head"
        role="button"
        tabIndex={0}
        aria-expanded={!isCollapsed}
        onClick={() => setIsCollapsed((prev) => !prev)}
        onKeyDown={(event) => {
          if (event.key === "Enter" || event.key === " ") {
            event.preventDefault();
            setIsCollapsed((prev) => !prev);
          }
        }}
      >
        <div className="head-text">
          <PiBookOpen className="head-icon" />
          <h2>Library</h2>
        </div>
        <div className="section-actions">
          <button
            className="action-btn add-btn"
            onClick={(event) => {
              event.stopPropagation();
              onRequestMaterial?.();
            }}
          >
            <PiPlus /> Request Material
          </button>
        </div>
      </div>

      {isCollapsed ? (
        <div className="container-collapsed-summary">
          <span>{libraryMaterials.length} category(ies)</span>
          <span>{totalResources} resource(s)</span>
          <span>{hasStats ? (stats.onlineAccess ? "online access active" : "online access inactive") : "stats pending"}</span>
        </div>
      ) : (
      <div className="container-body">
      
      {isLoading ? (
        <>
          <div className="library-stats">
            {[0, 1, 2, 3].map((item) => (
              <div key={item} className="library-stat-card">
                <Skeleton variant="circle" style={{ width: 36, height: 36, margin: "0 auto 8px" }} />
                <Skeleton style={{ width: "70%", height: 10, margin: "0 auto" }} />
                <Skeleton style={{ width: "40%", height: 14, margin: "8px auto 0" }} />
              </div>
            ))}
          </div>
          <div className="library-grid">
            {[0, 1].map((item) => (
              <div key={item} className="library-category">
                <Skeleton style={{ width: "60%", height: 14, marginBottom: 12 }} />
                <Skeleton style={{ width: "90%", height: 12 }} />
                <Skeleton style={{ width: "80%", height: 12 }} />
                <Skeleton style={{ width: "70%", height: 12 }} />
              </div>
            ))}
          </div>
        </>
      ) : !hasStats && !hasMaterials ? (
        <EmptyState
          icon={<PiBooks />}
          title="No library resources yet"
          message="Resources will appear here once they’re published."
        />
      ) : (
        <>
          {hasStats && (
            <div className="library-stats">
              <div className="library-stat-card">
                <div className="stat-icon">📚</div>
                <span className="stat-label">Borrowed Books</span>
                <span className="stat-value">{stats.borrowedBooks || 0}</span>
              </div>
              <div className="library-stat-card">
                <div className="stat-icon">⏰</div>
                <span className="stat-label">Due Soon</span>
                <span className="stat-value">{stats.dueBooks || 0}</span>
              </div>
              <div className="library-stat-card">
                <div className="stat-icon">🕒</div>
                <span className="stat-label">Reading Hours</span>
                <span className="stat-value">{stats.readingHours || 0}h</span>
              </div>
              <div className="library-stat-card">
                <div className="stat-icon">{stats.onlineAccess ? "✅" : "❌"}</div>
                <span className="stat-label">Online Access</span>
                <span className="stat-value">{stats.onlineAccess ? "Active" : "Inactive"}</span>
              </div>
            </div>
          )}

          {hasMaterials && (
            <div className="library-grid">
              {filteredMaterials.map((category, index) => (
                <div key={index} className="library-category">
                  <div className="category-header">
                    <div className="category-icon">
                      {category.icon || <PiBookOpen />}
                    </div>
                    <h3 className="category-title">{category.category}</h3>
                  </div>
                  <ul className="material-list">
                    {category.materials?.map((material, matIndex) => (
                      <li key={matIndex} className="material-item">
                        <span className="material-icon">
                          {category.category === "Course Materials" ? "📄" :
                           category.category === "Video Lectures" ? "🎬" :
                           category.category === "Past Papers" ? "📑" : "📖"}
                        </span>
                        <span className="material-name">{material.name}</span>
                        <span
                          className="material-action"
                          role="button"
                          tabIndex={0}
                          onClick={() => handleMaterialAction(material, "view")}
                          onKeyDown={(event) => {
                            if (event.key === "Enter") handleMaterialAction(material, "view");
                          }}
                        >
                          <PiEye />
                        </span>
                        <span
                          className="material-action"
                          role="button"
                          tabIndex={0}
                          onClick={() => handleMaterialAction(material, "download")}
                          onKeyDown={(event) => {
                            if (event.key === "Enter") handleMaterialAction(material, "download");
                          }}
                        >
                          <PiDownload />
                        </span>
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>
          )}
        </>
      )}
      
      {/* Quick Search */}
      <div className="quick-search">
        <div className="form-group">
          <label>Search Library Resources</label>
          <div className="search-input-group">
            <input
              type="text"
              className="form-control"
              placeholder="Search for books, papers, videos..."
              value={searchTerm}
              onChange={(event) => setSearchTerm(event.target.value)}
            />
            <button
              className="btn btn-primary"
              style={{ marginLeft: '0.5rem' }}
              onClick={() => setSearchTerm(searchTerm.trim())}
            >
              Search
            </button>
          </div>
        </div>
      </div>
      </div>
      )}
    </div>
  );
}
