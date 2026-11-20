import { PiChatCenteredText, PiNotePencil, PiUsers } from "react-icons/pi";
import Skeleton from "../../components/ui/Skeleton";
import EmptyState from "../../components/ui/EmptyState";

const getInitials = (name = "") =>
  name
    .split(" ")
    .filter(Boolean)
    .map((word) => word[0])
    .join("")
    .toUpperCase()
    .slice(0, 2);

export default function MembersSection({ members = [], onStartChat, isLoading }) {
  return (
    <div className="chat-section member-section">
      <div className="section-header">
        <span>Members</span>
        <span className="section-count">{isLoading ? "..." : members.length}</span>
      </div>

      <div className="member-list">
        {isLoading ? (
          [0, 1, 2, 3].map((item) => (
            <div key={item} className="member-list-item">
              <Skeleton variant="circle" style={{ width: 40, height: 40 }} />
              <div style={{ flex: 1 }}>
                <Skeleton style={{ width: "60%", height: 12 }} />
                <Skeleton style={{ width: "45%", height: 10, marginTop: 6 }} />
              </div>
              <Skeleton style={{ width: 70, height: 28 }} />
            </div>
          ))
        ) : members.length === 0 ? (
          <EmptyState
            icon={<PiUsers />}
            title="No members found"
            message="Try another search or filter."
          />
        ) : (
          members.map((member) => {
            const isFeedback = member.channelType === "feedback";
            return (
              <div key={member.id} className="member-list-item" onClick={() => onStartChat(member)}>
                <div className="member-list-avatar">{getInitials(member.name)}</div>

                <div className="member-list-info">
                  <div className="member-list-name-row">
                    <span className="member-list-name">{member.name}</span>
                    <span className={`member-role-badge role-${member.roleKey || "member"}`}>
                      {member.role}
                    </span>
                  </div>
                  <div className="member-list-meta-row">
                    <span className={`presence-dot status-${member.status || "offline"}`} />
                    <span className="member-list-meta-text">
                      {member.subtitle || member.department || "Member"}
                    </span>
                  </div>
                </div>

                <button
                  type="button"
                  className="member-action-btn"
                  onClick={(event) => {
                    event.stopPropagation();
                    onStartChat(member);
                  }}
                >
                  {isFeedback ? <PiNotePencil /> : <PiChatCenteredText />}
                  {isFeedback ? "Feedback" : "Chat"}
                </button>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}
