import { useState, useEffect } from "react";
import { clearStoredTokens, getStoredTokens, setStoredTokens } from "./api";
import { applyBrand, collegeColor } from "./theme";
import { onSessionEnded, signOutEverywhere } from "../../../shared/apps";
import { AuthContext } from "./auth-context";

export const AuthProvider = ({ children }) => {
  // load from localStorage (dev). In prod use httpOnly cookies or secure storage.
  const [user, setUser] = useState(() => {
    try {
      const raw = localStorage.getItem("adboard_user");
      return raw ? JSON.parse(raw) : null;
    } catch {
      return null;
    }
  });

  // Once we know the user's college, the app takes on its colours.
  useEffect(() => {
    applyBrand(collegeColor(user));
  }, [user]);

  // persist
  useEffect(() => {
    try {
      if (user) localStorage.setItem("adboard_user", JSON.stringify(user));
      else localStorage.removeItem("adboard_user");
    } catch {
      // ignore storage errors
    }
  }, [user]);

  const login = (session) => {
    if (!session) return;
    const nextUser = session.user || session;
    const accessToken = session.accessToken || session.token;
    const refreshToken = session.refreshToken;
    if (accessToken || refreshToken) {
      setStoredTokens({
        ...getStoredTokens(),
        accessToken,
        refreshToken
      });
    }
    setUser(nextUser);
  };

  // A session that can't be renewed is over; the other apps keep theirs.
  useEffect(
    () =>
      onSessionEnded(() => {
        setUser(null);
        clearStoredTokens();
      }),
    []
  );

  const logout = () => {
    setUser(null);
    clearStoredTokens();
    // The server session is shared with Howfar and Lekcha, so sign out of them too.
    signOutEverywhere();
  };

  const switchRole = (newRole) => {
    setUser((prev) => (prev ? { ...prev, activeRole: newRole } : prev));
  };

  const updateUser = (patch) => setUser((u) => (u ? { ...u, ...patch } : u));

  return (
    <AuthContext.Provider
      value={{
        user,
        login,
        logout,
        switchRole,
        updateActiveRole: switchRole,
        updateUser
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};
