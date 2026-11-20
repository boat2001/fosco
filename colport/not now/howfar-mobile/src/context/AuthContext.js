import React, { createContext, useContext, useEffect, useState } from 'react';
import {
  clearStoredTokens,
  clearStoredUser,
  getStoredTokens,
  getStoredUser,
  setStoredTokens,
  setStoredUser
} from '../lib/api';

const AuthContext = createContext();

export const useAuth = () => useContext(AuthContext);

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const loadSession = async () => {
      const storedUser = await getStoredUser();
      setUser(storedUser);
      setIsLoading(false);
    };
    loadSession();
  }, []);

  const login = async (session) => {
    if (!session) return;
    const nextUser = session.user || session;
    const accessToken = session.accessToken || session.token;
    const refreshToken = session.refreshToken;
    if (accessToken || refreshToken) {
      const existing = (await getStoredTokens()) || {};
      await setStoredTokens({
        ...existing,
        accessToken,
        refreshToken
      });
    }
    await setStoredUser(nextUser);
    setUser(nextUser);
  };

  const logout = async () => {
    await clearStoredTokens();
    await clearStoredUser();
    setUser(null);
  };

  const updateUser = async (patch) => {
    if (!user) return;
    const nextUser = { ...user, ...patch };
    await setStoredUser(nextUser);
    setUser(nextUser);
  };

  return (
    <AuthContext.Provider value={{ user, isLoading, login, logout, updateUser }}>
      {children}
    </AuthContext.Provider>
  );
};
