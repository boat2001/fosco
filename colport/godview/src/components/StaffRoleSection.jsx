import { staffTypeOptions } from '../lib/constants';
import { formatRoleLabel } from '../lib/format';

export default function StaffRoleSection({ staff, staffLoading, staffError, onStaffTypeChange, staffMix }) {
  return (
    <section className="card staff-card">
      <div className="card-head">
        <h2>Staff role assignment</h2>
        <span>Administrator / Lecturer controls</span>
      </div>
      <div className="staff-mix-grid">
        {staffMix.map((item) => (
          <article key={item.key} className="staff-mix-item">
            <p>{item.label}</p>
            <h3>{item.count}</h3>
            <span>{item.share}% of tracked staff</span>
          </article>
        ))}
      </div>
      {staffError ? <div className="alert">{staffError}</div> : null}
      <div className="table-scroll">
        <table className="staff-table">
          <thead>
            <tr>
              <th>Name</th>
              <th>Module roles</th>
              <th>Staff type</th>
              <th>Status</th>
            </tr>
          </thead>
          <tbody>
            {staffLoading ? (
              <tr>
                <td colSpan="4">Loading staff...</td>
              </tr>
            ) : staff.length === 0 ? (
              <tr>
                <td colSpan="4">No staff records yet.</td>
              </tr>
            ) : (
              staff.map((member) => {
                const currentStaffType = member.staffType || (member.isLecturer ? 'lecturer' : 'administrator');
                const roleTags = (member.roles || []).filter(Boolean).map((role) => formatRoleLabel(role));
                const activeRoleLabel = formatRoleLabel(member.activeRole || member.mainRole);
                return (
                  <tr key={member.id}>
                    <td>
                      <div className="staff-name">
                        <strong>{member.name || member.email}</strong>
                        <span>{member.email}</span>
                      </div>
                    </td>
                    <td>
                      <div className="role-tags">
                        {activeRoleLabel && <span className="tag subtle">{activeRoleLabel}</span>}
                        {roleTags.map((role) => (
                          <span key={role} className="tag neutral">
                            {role}
                          </span>
                        ))}
                      </div>
                    </td>
                    <td>
                      <select
                        value={currentStaffType}
                        onChange={(event) => onStaffTypeChange(member.id, event.target.value)}
                      >
                        {staffTypeOptions.map((option) => (
                          <option key={option.value} value={option.value}>
                            {option.label}
                          </option>
                        ))}
                      </select>
                    </td>
                    <td>
                      <span className={`pill ${String(member.status || '').toLowerCase()}`}>
                        {member.status || 'Active'}
                      </span>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>
    </section>
  );
}
