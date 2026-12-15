<<<<<<< HEAD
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
=======
import { useState } from 'react';

import {
  getCurrentUser,
  authenticateDemo,
  clearUser,
  saveUser
} from '../services/authService.js';

export default function useAuth() {
  const [user, setUser] = useState(() => getCurrentUser());

  function login(credentials) {
    const authenticatedUser = authenticateDemo(credentials);
    setUser(authenticatedUser);
    return authenticatedUser;
  }

  function updateUser(updated) {
    saveUser(updated);
    setUser(updated);
  }

  function logout() {
    clearUser();
    setUser(null);
  }

  return {
    user,
    isAuthenticated: Boolean(user),
    login,
    logout,
    updateUser
>>>>>>> 7f1c4ffe817425cdbbb00106327b4d01ec2ba0b2
  };
}
