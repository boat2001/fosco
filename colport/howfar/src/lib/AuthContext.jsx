import { createContext, useContext, useState, useEffect } from "react";
import { clearStoredTokens, getStoredTokens, setStoredTokens } from "./api";
import { applyBrand, collegeColor } from "./theme";
import { onSessionEnded, signOutEverywhere } from "../../../shared/apps";

const AuthContext = createContext();
const CACHE_PREFIX = "howfar_cache_";

export const AuthProvider = ({ children }) => {
  // load from localStorage (dev). In prod use httpOnly cookies or secure storage.
  const [user, setUser] = useState(() => {
    try {
      const raw = localStorage.getItem("howfar_user");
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
      if (user) localStorage.setItem("howfar_user", JSON.stringify(user));
      else localStorage.removeItem("howfar_user");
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

  // Forgets this app's session; the other apps keep theirs.
  const forget = () => {
    try {
      localStorage.removeItem("howfar_user");
      localStorage.removeItem("howfar_college");
      Object.keys(localStorage)
        .filter((key) => key.startsWith(CACHE_PREFIX))
        .forEach((key) => localStorage.removeItem(key));
    } catch {
      // ignore storage errors
    }
    setUser(null);
    clearStoredTokens();
  };

  useEffect(() => onSessionEnded(forget), []);

  const logout = () => {
    forget();
    // The server session is shared with Lekcha and Adboard, so sign out of them too.
    signOutEverywhere();
  };

  const switchRole = (newRole) => {
    setUser((prev) => (prev ? { ...prev, activeRole: newRole } : prev));
  };

  const updateUser = (patch) => setUser((u) => (u ? { ...u, ...patch } : u));
  const updateUserSettings = (settings) =>
    setUser((u) =>
      u ? { ...u, settings: { ...(u.settings || {}), ...(settings || {}) } } : u
    );

  return (
    <AuthContext.Provider
      value={{
        user,
        login,
        logout,
        switchRole,
        updateActiveRole: switchRole,
        updateUser,
        updateUserSettings
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => useContext(AuthContext);
