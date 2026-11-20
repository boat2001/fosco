import { createContext, useCallback, useContext, useEffect, useState } from "react";
import { api, getStoredUser, setStoredTokens, setStoredUser } from "./api";
import { appsFor, onSessionEnded, signOutEverywhere } from "../../../shared/apps";

const AuthContext = createContext(null);

export { isLecturer } from "../../../shared/apps";

/** Students and lecturers use Lekcha; other staff belong in Adboard. */
export const canUseLekcha = (user) => appsFor(user).includes("lekcha");

export function AuthProvider({ children }) {
  const [user, setUser] = useState(getStoredUser);

  const login = useCallback((session) => {
    const nextUser = session.user || session;
    setStoredTokens({
      accessToken: session.accessToken || session.token,
      refreshToken: session.refreshToken
    });
    setStoredUser(nextUser);
    setUser(nextUser);
  }, []);

  // A session that can't be renewed is over; the other apps keep theirs.
  useEffect(
    () =>
      onSessionEnded(() => {
        setStoredTokens(null);
        setStoredUser(null);
        setUser(null);
      }),
    []
  );

  const logout = useCallback(() => {
    api.post("/auth/logout", {}, { retry: false }).catch(() => {});
    setStoredTokens(null);
    setStoredUser(null);
    setUser(null);
    // The server session is shared with Howfar and Adboard, so sign out of them too.
    signOutEverywhere();
  }, []);

  return <AuthContext.Provider value={{ user, login, logout }}>{children}</AuthContext.Provider>;
}

export const useAuth = () => useContext(AuthContext);
