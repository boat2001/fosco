import { useEffect, useState } from "react";
import { Helmet } from "react-helmet";
import { useAuth } from "../lib/AuthContext";
import { useData } from "../lib/DataContext";
import { api, safeRequest } from "../lib/api";
import "./Account.css";

const MyAccount = () => {
  const { user: authUser } = useAuth();
  const {
    currentUser,
    updateUserProfile,
    userDisplayRole,
    isLoading: dataLoading
  } = useData();

  const [isLoading, setIsLoading] = useState(false);
  const [editMode, setEditMode] = useState(false);
  const [formData, setFormData] = useState({});
  const [lockedFields, setLockedFields] = useState({});
  const [isRequestingPermission, setIsRequestingPermission] = useState(false);
  const [permissionNotice, setPermissionNotice] = useState({ type: "", text: "" });

  const displayUser = currentUser || authUser;

  useEffect(() => {
    if (!displayUser) return;

    setFormData({
      firstName: displayUser.firstName || "",
      lastName: displayUser.lastName || "",
      email: displayUser.email || "",
      phone: displayUser.phone || "",
      bio: displayUser.bio || "",
      program: displayUser.program || "",
      year: displayUser.year || ""
    });
  }, [displayUser]);

  const handleInputChange = (event) => {
    const { name, value } = event.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
  };

  const isFilled = (value) => String(value ?? "").trim().length > 0;

  const enterAddInfoMode = () => {
    const nextLocked = {
      firstName: isFilled(displayUser?.firstName),
      lastName: isFilled(displayUser?.lastName),
      email: isFilled(displayUser?.email),
      phone: isFilled(displayUser?.phone),
      program: isFilled(displayUser?.program),
      year: isFilled(displayUser?.year),
      bio: isFilled(displayUser?.bio)
    };
    setLockedFields(nextLocked);
    setEditMode(true);
  };

  const handleSaveProfile = async () => {
    const addOnlyPayload = {};
    if (!lockedFields.firstName && isFilled(formData.firstName)) addOnlyPayload.firstName = formData.firstName.trim();
    if (!lockedFields.lastName && isFilled(formData.lastName)) addOnlyPayload.lastName = formData.lastName.trim();
    if (!lockedFields.email && isFilled(formData.email)) addOnlyPayload.email = formData.email.trim();
    if (!lockedFields.phone && isFilled(formData.phone)) addOnlyPayload.phone = formData.phone.trim();
    if (!lockedFields.program && isFilled(formData.program)) addOnlyPayload.program = formData.program.trim();
    if (!lockedFields.year && isFilled(formData.year)) addOnlyPayload.year = formData.year.trim();
    if (!lockedFields.bio && isFilled(formData.bio)) addOnlyPayload.bio = formData.bio.trim();

    if (Object.keys(addOnlyPayload).length === 0) {
      setEditMode(false);
      return;
    }

    setIsLoading(true);
    try {
      const result = await updateUserProfile(addOnlyPayload);
      if (result?.success) {
        setEditMode(false);
      }
    } finally {
      setIsLoading(false);
    }
  };

  const handleAskPermission = async () => {
    const requesterName =
      displayUser?.fullName ||
      [displayUser?.firstName, displayUser?.lastName].filter(Boolean).join(" ") ||
      "Student";
    const requesterId = displayUser?.studentId || displayUser?.staffId || displayUser?.id || "Unknown ID";

    setIsRequestingPermission(true);
    setPermissionNotice({ type: "", text: "" });

    const { data, error } = await safeRequest(() =>
      api.post("/tickets", {
        subject: "Request to edit student information",
        category: "Registry",
        priority: "high",
        message: `${requesterName} (${requesterId}) wishes to make a change to his or her info and is requesting permission from the registry office.`
      })
    );

    if (error) {
      setPermissionNotice({ type: "error", text: error });
      setIsRequestingPermission(false);
      return;
    }

    const ticketId = data?._id || data?.id;
    setPermissionNotice({
      type: "success",
      text: ticketId
        ? `Permission request sent to registry (Ticket #${ticketId}).`
        : "Permission request sent to registry."
    });
    setIsRequestingPermission(false);
  };

  if (dataLoading) {
    return (
      <main className="main account-page account-mvp">
        <Helmet>
          <title>Account | Howfar</title>
        </Helmet>

        <div className="account-header">
          <h1 className="page-head">Account</h1>
        </div>
        <div className="greeting">
          <span>Manage your account essentials.</span>
        </div>
        <hr />

        <section className="account-mvp-shell">
          <div className="account-mvp-card">
            <p>Loading account information...</p>
          </div>
        </section>
      </main>
    );
  }

  const fullName =
    displayUser?.fullName ||
    [displayUser?.firstName, displayUser?.lastName].filter(Boolean).join(" ") ||
    "Not set";
  const studentId = displayUser?.studentId || displayUser?.staffId || "Not assigned";
  const category = displayUser?.category || userDisplayRole || displayUser?.activeRole || "Not set";
  const program = displayUser?.program || displayUser?.department || "Not set";
  const level = displayUser?.level || displayUser?.year || displayUser?.position || "Not set";

  return (
    <main className="main account-page account-mvp">
      <Helmet>
        <title>Account | Howfar</title>
      </Helmet>

      <div className="account-header">
        <h1 className="page-head">Account</h1>
        {!editMode ? (
          <button className="btn btn-secondary account-mvp-header-edit" onClick={enterAddInfoMode}>
            Edit
          </button>
        ) : null}
      </div>
      <div className="greeting">
        <span>Manage your account essentials.</span>
      </div>
      <hr />

      <section className={`account-mvp-shell${editMode ? "" : " account-mvp-shell-grid"}`}>
        {editMode ? (
          <div className="account-mvp-card">
            <div className="account-mvp-head">
              <h2>Edit Profile</h2>
              <p>Note: You can only edit the fields that are empty.</p>
            </div>
            <div className="account-mvp-permission-box">
              <p className="account-mvp-add-note">
                If you wish to make a change to your info, ask for permission to edit your
                college info from the registry office. If allowed, then you do so.
              </p>
              <button
                className="btn btn-secondary account-mvp-permission-btn"
                onClick={handleAskPermission}
                disabled={isRequestingPermission}
              >
                {isRequestingPermission ? "Sending..." : "Ask Permission"}
              </button>
              {permissionNotice.text ? (
                <p className={`account-mvp-permission-notice ${permissionNotice.type}`}>
                  {permissionNotice.text}
                </p>
              ) : null}
            </div>
            <div className="account-mvp-form-grid">
              <label>
                <span>First Name</span>
                <input
                  name="firstName"
                  value={formData.firstName || ""}
                  onChange={handleInputChange}
                  disabled={Boolean(lockedFields.firstName)}
                />
              </label>
              <label>
                <span>Last Name</span>
                <input
                  name="lastName"
                  value={formData.lastName || ""}
                  onChange={handleInputChange}
                  disabled={Boolean(lockedFields.lastName)}
                />
              </label>
              <label>
                <span>Email</span>
                <input
                  name="email"
                  type="email"
                  value={formData.email || ""}
                  onChange={handleInputChange}
                  disabled={Boolean(lockedFields.email)}
                />
              </label>
              <label>
                <span>Phone</span>
                <input
                  name="phone"
                  value={formData.phone || ""}
                  onChange={handleInputChange}
                  disabled={Boolean(lockedFields.phone)}
                />
              </label>
              <label>
                <span>Program</span>
                <input
                  name="program"
                  value={formData.program || ""}
                  onChange={handleInputChange}
                  disabled={Boolean(lockedFields.program)}
                />
              </label>
              <label>
                <span>Level / Year</span>
                <input
                  name="year"
                  value={formData.year || ""}
                  onChange={handleInputChange}
                  disabled={Boolean(lockedFields.year)}
                />
              </label>
              <label className="full">
                <span>Bio</span>
                <textarea
                  name="bio"
                  rows="3"
                  value={formData.bio || ""}
                  onChange={handleInputChange}
                  disabled={Boolean(lockedFields.bio)}
                />
              </label>
            </div>

            <div className="account-mvp-actions">
              <button className="btn btn-secondary" onClick={() => setEditMode(false)} disabled={isLoading}>
                Cancel
              </button>
              <button className="btn btn-primary" onClick={handleSaveProfile} disabled={isLoading}>
                {isLoading ? "Saving..." : "Save"}
              </button>
            </div>
          </div>
        ) : (
          <>
            <div className="account-mvp-card">
              <h2 className="account-mvp-section-title">Personal</h2>
              <div className="account-mvp-row"><span>Full Name</span><strong>{fullName}</strong></div>
              <div className="account-mvp-row"><span>Student ID</span><strong>{studentId}</strong></div>
              <div className="account-mvp-row"><span>Email</span><strong>{displayUser?.email || "Not set"}</strong></div>
              <div className="account-mvp-row"><span>Phone</span><strong>{displayUser?.phone || "Not set"}</strong></div>
            </div>

            <div className="account-mvp-card">
              <h2 className="account-mvp-section-title">Academic</h2>
              <div className="account-mvp-row"><span>Category</span><strong>{category}</strong></div>
              <div className="account-mvp-row"><span>Program</span><strong>{program}</strong></div>
              <div className="account-mvp-row"><span>Level</span><strong>{level}</strong></div>
              <div className="account-mvp-row"><span>Status</span><strong>{userDisplayRole || displayUser?.activeRole || "Not set"}</strong></div>
            </div>

            <div className="account-mvp-card account-mvp-bio-card">
              <h2>Bio</h2>
              <p className="account-mvp-bio-text">{displayUser?.bio || "Not set"}</p>
            </div>
          </>
        )}
      </section>
    </main>
  );
};

export default MyAccount;
