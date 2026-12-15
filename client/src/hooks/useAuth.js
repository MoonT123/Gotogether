import { useCallback, useEffect, useState } from 'react';
import {
  hasStoredSession,
  restoreSession,
  logoutSession,
  updateProfile
} from '../services/authService';

export default function useAuth() {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(() => hasStoredSession());

  useEffect(() => {
    if (!hasStoredSession()) {
      setLoading(false);
      return;
    }

    let cancelled = false;
    restoreSession()
      .then((profile) => {
        if (!cancelled) setUser(profile);
      })
      .catch(() => {
        if (!cancelled) setUser(null);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, []);

  const login = useCallback((authenticatedUser) => {
    setUser(authenticatedUser);
    return authenticatedUser;
  }, []);

  const logout = useCallback(() => {
    logoutSession();
    setUser(null);
  }, []);

  const updateUser = useCallback(async (fields) => {
    const updated = await updateProfile(fields);
    setUser(updated);
    return updated;
  }, []);

  return {
    user,
    loading,
    isAuthenticated: Boolean(user),
    login,
    logout,
    updateUser,
    setUser
  };
}
