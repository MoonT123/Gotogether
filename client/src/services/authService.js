import {
  getToken,
  setToken,
  login as loginApi,
  getGoogleAuthConfig as getGoogleAuthConfigApi,
  loginWithGoogle as loginWithGoogleApi,
  register as registerApi,
  logout as logoutApi,
  getMe,
  updateMe,
  changePassword as changePasswordApi,
  forgotPassword as forgotPasswordApi,
  resetPassword as resetPasswordApi
} from './api';

const EMAIL = /^\S+@\S+\.\S+$/;

export const isValidEmail = (value) => EMAIL.test(String(value || '').trim());

export const hasStoredSession = () => Boolean(getToken());

export async function restoreSession() {
  if (!getToken()) return null;
  try {
    return await getMe();
  } catch (error) {
    if (error?.status === 401) {
      setToken(null);
    }
    throw error;
  }
}

export async function loginWithEmail(email, password) {
  return loginApi(email, password);
}

export async function loginWithGoogle(idToken) {
  return loginWithGoogleApi(idToken);
}

export async function fetchGoogleAuthConfig() {
  const res = await getGoogleAuthConfigApi();
  return res?.data || { enabled: false, clientId: null };
}

export async function registerAccount(fields) {
  return registerApi(fields);
}

export async function logoutSession() {
  await logoutApi();
}

export async function updateProfile(fields) {
  return updateMe(fields);
}

export async function updatePassword(currentPassword, newPassword) {
  return changePasswordApi(currentPassword, newPassword);
}

export async function requestPasswordReset(email) {
  return forgotPasswordApi(email);
}

export async function confirmPasswordReset(token, newPassword) {
  return resetPasswordApi(token, newPassword);
}
