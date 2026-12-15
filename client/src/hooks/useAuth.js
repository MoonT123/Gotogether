import { useCallback, useEffect, useState } from 'react';
import * as api from '../services/api.js';

export default function useAuth() {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(Boolean(api.getToken()));

  useEffect(() => {
    let active = true;
    if (!api.getToken()) {
      setLoading(false);
      return () => { active = false; };
    }
    api.getMe()
      .then((current) => { if (active) setUser(current); })
      .catch(() => { api.setToken(null); if (active) setUser(null); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, []);

  const login = useCallback(async (credentials, register = false) => {
    const authenticatedUser = register
      ? await api.register(credentials)
      : await api.login(credentials.email, credentials.password);
    setUser(authenticatedUser);
    return authenticatedUser;
  }, []);

  const loginWithGoogle = useCallback(async (idToken) => {
    const authenticatedUser = await api.loginWithGoogle(idToken);
    setUser(authenticatedUser);
    return authenticatedUser;
  }, []);

  const updateUser = useCallback(async (fields) => {
    const updated = await api.updateMe(fields);
    setUser(updated);
    return updated;
  }, []);

  const logout = useCallback(async () => {
    try { await api.logout(); } catch { /* local sign-out still completes if the API is unreachable */ }
    finally { setUser(null); }
  }, []);

  return { user, loading, isAuthenticated: Boolean(user), login, loginWithGoogle, logout, updateUser };
}
