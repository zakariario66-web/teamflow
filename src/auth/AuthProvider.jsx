import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  AUTH_EXPIRED_EVENT,
  clearAccessToken,
  getAccessToken,
  loginUser,
  storeAccessToken,
} from '../api/tasks';
import { AuthContext } from './auth-context';

function AuthProvider({ children }) {
  const [accessToken, setAccessToken] = useState(getAccessToken);

  useEffect(() => {
    function handleAuthExpired() {
      setAccessToken(null);
    }

    window.addEventListener(AUTH_EXPIRED_EVENT, handleAuthExpired);
    return () => window.removeEventListener(AUTH_EXPIRED_EVENT, handleAuthExpired);
  }, []);

  const login = useCallback(async (credentials) => {
    const response = await loginUser(credentials);
    storeAccessToken(response.access_token);
    setAccessToken(response.access_token);
  }, []);

  const logout = useCallback(() => {
    clearAccessToken();
    setAccessToken(null);
  }, []);

  const value = useMemo(
    () => ({ accessToken, isAuthenticated: Boolean(accessToken), login, logout }),
    [accessToken, login, logout],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export default AuthProvider;
