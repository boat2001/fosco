import { 
  PiBookOpen,
  PiChurch,
  PiBuilding,
  PiMusicNotes,
  PiFlag,
  PiCode,
  PiFootball
} from "react-icons/pi";
import Skeleton from "../../components/ui/Skeleton";
import EmptyState from "../../components/ui/EmptyState";

export default function GroupsSection({ groups = [], onJoinGroup, onSelectGroup, isLoading }) {
  const categoryIcons = {
    academic: <PiBookOpen />,
    religious: <PiChurch />,
    departmental: <PiBuilding />,
    entertainment: <PiMusicNotes />,
    political: <PiFlag />,
    technical: <PiCode />,
    sports: <PiFootball />
  };

  const getCategoryIcon = (category) => {
    return categoryIcons[category] || <PiBuilding />;
  };

  const getCategoryName = (category) => {
    const names = {
      academic: "Academic",
      religious: "Religious",
      departmental: "Departmental",
      entertainment: "Entertainment",
      political: "Political",
      technical: "Technical",
      sports: "Sports"
    };
    return names[category] || category;
  };

  return (
    <div className="chat-section">
      <div className="section-header">
        <span>Student Groups</span>
      </div>
      
      <div className="groups-grid">
        {isLoading ? (
          [0, 1, 2].map((item) => (
            <div key={item} className="group-card">
              <Skeleton style={{ width: "60%", height: 12 }} />
              <Skeleton style={{ width: "80%", height: 10 }} />
              <Skeleton style={{ width: "50%", height: 12 }} />
            </div>
          ))
        ) : groups.length === 0 ? (
          <EmptyState
            icon={<PiBuilding />}
            title="No groups available"
            message="Groups will appear here when they’re created."
          />
        ) : (
          groups.map((group) => (
            <div
              key={group.id}
              className={`group-card ${group.category}`}
              onClick={() => onSelectGroup(group)}
            >
              <div className="group-header">
                <div className="group-icon">
                  {getCategoryIcon(group.category)}
                </div>
                <div>
                  <div className="group-title">{group.name}</div>
                  <span className="group-category">{getCategoryName(group.category)}</span>
                </div>
              </div>
              
              <p className="group-description">{group.description}</p>
              
              <div className="group-stats">
                <div className="group-members">
                  <span className="member-count">{group.memberCount}</span>
                  <span>members</span>
                </div>
                <button
                  className={`join-btn ${group.joined ? 'joined' : ''}`}
                  onClick={(e) => {
                    e.stopPropagation();
                    onJoinGroup(group);
                  }}
                >
                  {group.joined ? 'Joined' : 'Join'}
                </button>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}

