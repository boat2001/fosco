import { useState } from 'react';
import {
  api,
  safeRequest,
  getStoredTokens,
  setStoredTokens,
  clearStoredTokens,
  getStoredUser,
  setStoredUser,
  clearStoredUser
} from '../lib/api';
import { defaultCollegeOptions, rangeOptions } from '../lib/constants';

export function useAuthSession() {
  const [session, setSession] = useState(() => getStoredTokens());
  const [user, setUser] = useState(() => getStoredUser());
  const [loginForm, setLoginForm] = useState({
    email: '',
    password: '',
    collegeId: ''
  });
  const [authError, setAuthError] = useState('');
  const [authLoading, setAuthLoading] = useState(false);

  const handleLogin = async ({ onSuccess } = {}) => {
    setAuthError('');
    setAuthLoading(true);
    const { data: sessionData, error: loginError } = await safeRequest(() =>
      api.post('/auth/admin/login', {
        email: loginForm.email,
        password: loginForm.password,
        collegeId: loginForm.collegeId
      })
    );
    if (loginError) {
      setAuthError(loginError);
      setAuthLoading(false);
      return;
    }
    const nextTokens = {
      accessToken: sessionData.accessToken,
      refreshToken: sessionData.refreshToken
    };
    setStoredTokens(nextTokens);
    setStoredUser({ ...sessionData.user, collegeId: loginForm.collegeId });
    setSession(nextTokens);
    setUser(sessionData.user);
    setAuthLoading(false);
    if (onSuccess) onSuccess(loginForm.collegeId);
  };

  const handleLogout = () => {
    clearStoredTokens();
    clearStoredUser();
    setSession(null);
    setUser(null);
  };

  return {
    session,
    user,
    setUser,
    loginForm,
    setLoginForm,
    authError,
    authLoading,
    handleLogin,
    handleLogout,
    defaultCollegeOptions,
    rangeOptions
  };
}
