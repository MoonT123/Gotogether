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
  };
}
