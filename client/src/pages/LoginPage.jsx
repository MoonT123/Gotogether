import { useCallback, useEffect, useRef, useState } from 'react';

import {
  isValidEmail,
  loginWithEmail,
  loginWithGoogle,
  fetchGoogleAuthConfig,
  registerAccount,
  requestPasswordReset,
  confirmPasswordReset
} from '../services/authService';

import {
  scene,
  logo
} from '../utils/illustrations';

import Illustration from '../components/Illustration';

const ENV_GOOGLE_CLIENT_ID = (import.meta.env.VITE_GOOGLE_CLIENT_ID || '').trim();
const GOOGLE_SCRIPT_URL = 'https://accounts.google.com/gsi/client';
let googleScriptPromise;

function isConfiguredGoogleClientId(value) {
  return Boolean(
    value &&
    !value.startsWith('your-google-oauth-client-id') &&
    value.includes('.apps.googleusercontent.com')
  );
}

function loadGoogleIdentityServices() {
  if (window.google?.accounts?.id) {
    return Promise.resolve(window.google.accounts.id);
  }

  if (!googleScriptPromise) {
    googleScriptPromise = new Promise((resolve, reject) => {
      const script = document.createElement('script');
      script.src = GOOGLE_SCRIPT_URL;
      script.async = true;
      script.defer = true;
      script.onload = () => {
        if (window.google?.accounts?.id) {
          resolve(window.google.accounts.id);
        } else {
          reject(new Error('Google Sign-In could not be initialized.'));
        }
      };
      script.onerror = () => reject(new Error('Could not load Google Sign-In. Check your connection and try again.'));
      document.head.appendChild(script);
    }).catch((error) => {
      googleScriptPromise = null;
      throw error;
    });
  }

  return googleScriptPromise;
}

export default function LoginPage({
  register,
  onLogin,
  notify
}) {
  const [error, setError] = useState('');
  const [info, setInfo] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [resetMode, setResetMode] = useState(false);
  const [resetStage, setResetStage] = useState('request'); // 'request' | 'confirm'
  const [googleClientId, setGoogleClientId] = useState(() =>
    isConfiguredGoogleClientId(ENV_GOOGLE_CLIENT_ID) ? ENV_GOOGLE_CLIENT_ID : ''
  );
  const [googleConfigLoading, setGoogleConfigLoading] = useState(
    () => !isConfiguredGoogleClientId(ENV_GOOGLE_CLIENT_ID)
  );
  const googleButtonRef = useRef(null);
  const googleRequestRef = useRef(false);

  const [form, setForm] = useState({
    name: '',
    email: '',
    password: '',
    confirm: '',
    dob: '',
    gender: 'Prefer not to say',
    resetToken: '',
    newPassword: ''
  });

  const change = (e) => {
    setForm((current) => ({
      ...current,
      [e.target.name]: e.target.value
    }));
  };

  const completeGoogleSignIn = useCallback(async (credential) => {
    if (!credential) {
      setError('Google did not return an ID token. Please try again.');
      return;
    }
    if (googleRequestRef.current) return;

    googleRequestRef.current = true;
    setError('');
    setSubmitting(true);
    try {
      const user = await loginWithGoogle(credential);
      onLogin(user);
      notify('Welcome, ' + user.name + '!');
      window.location.hash = 'profile';
    } catch (err) {
      setError(err.message || 'Google sign-in failed. Please try again.');
    } finally {
      googleRequestRef.current = false;
      setSubmitting(false);
    }
  }, [onLogin, notify]);

  useEffect(() => {
    if (isConfiguredGoogleClientId(ENV_GOOGLE_CLIENT_ID)) return undefined;

    let active = true;
    fetchGoogleAuthConfig()
      .then((cfg) => {
        if (!active) return;
        if (isConfiguredGoogleClientId(cfg?.clientId)) {
          setGoogleClientId(cfg.clientId.trim());
        }
      })
      .catch(() => {})
      .finally(() => {
        if (active) setGoogleConfigLoading(false);
      });

    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (resetMode || !googleClientId || !googleButtonRef.current) return undefined;

    let active = true;
    loadGoogleIdentityServices()
      .then((googleId) => {
        if (!active || !googleButtonRef.current) return;

        googleId.initialize({
          client_id: googleClientId,
          callback: (response) => {
            void completeGoogleSignIn(response.credential);
          }
        });
        googleId.renderButton(googleButtonRef.current, {
          type: 'standard',
          theme: 'outline',
          size: 'large',
          text: 'continue_with',
          shape: 'rectangular',
          width: Math.min(googleButtonRef.current.clientWidth || 360, 400)
        });
      })
      .catch((err) => {
        if (active) setError(err.message || 'Could not load Google Sign-In.');
      });

    return () => {
      active = false;
      googleButtonRef.current?.replaceChildren();
    };
  }, [completeGoogleSignIn, googleClientId, resetMode]);

  async function submit(e) {
    e.preventDefault();
    setError('');
    setInfo('');

    if (resetMode) {
      if (resetStage === 'request') {
        if (!isValidEmail(form.email)) {
          setError('Enter an email like you@example.com.');
          return;
        }
        setSubmitting(true);
        try {
          const res = await requestPasswordReset(form.email.trim());
          if (res?.data?.devResetToken) {
            setForm((c) => ({ ...c, resetToken: res.data.devResetToken }));
          }
          setInfo(res?.data?.message || 'If an account exists, a reset token was created.');
          setResetStage('confirm');
        } catch (err) {
          setError(err.message || 'Could not request password reset.');
        } finally {
          setSubmitting(false);
        }
        return;
      }

      if (!form.resetToken.trim()) {
        setError('Enter the reset token.');
        return;
      }
      if (form.newPassword.length < 8) {
        setError('Use at least 8 characters for the new password.');
        return;
      }
      setSubmitting(true);
      try {
        const user = await confirmPasswordReset(form.resetToken.trim(), form.newPassword);
        onLogin(user);
        notify('Password reset. Welcome back!');
        window.location.hash = 'profile';
      } catch (err) {
        setError(err.message || 'Could not reset password.');
      } finally {
        setSubmitting(false);
      }
      return;
    }

    const message =
      register && !form.name.trim()
        ? 'Enter your full name.'
        : !isValidEmail(form.email)
        ? 'Enter an email like you@example.com.'
        : form.password.length < (register ? 8 : 1)
        ? register
          ? 'Use at least 8 characters for the password.'
          : 'Enter your password.'
        : register && form.password !== form.confirm
        ? 'The two passwords do not match.'
        : '';

    if (message) {
      setError(message);
      return;
    }

    setSubmitting(true);
    try {
      const user = register
        ? await registerAccount({
            name: form.name.trim(),
            email: form.email.trim(),
            password: form.password,
            confirmPassword: form.confirm,
            dateOfBirth: form.dob || undefined,
            gender: form.gender || undefined
          })
        : await loginWithEmail(form.email.trim(), form.password);

      onLogin(user);
      notify('Welcome, ' + user.name + '!');
      window.location.hash = 'profile';
    } catch (err) {
      const fieldMsg = err?.errors?.[0]?.message;
      setError(fieldMsg || err.message || 'Authentication failed.');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="auth">

      <Illustration
        html={scene()}
        className="scene-holder"
      />

      <div className="wrap">

        <form
          className="card"
          onSubmit={submit}
          noValidate
        >

          <div className="center">

            <span className="logo">
              <Illustration html={logo} />
              GoTogether
            </span>

            <h2
              style={{
                fontSize: '1.4rem',
                marginTop: 6
              }}
            >
              {resetMode
                ? 'Reset your password'
                : register
                ? 'A little hello. A lovely beginning.'
                : 'Welcome to GoTogether!'}
            </h2>

            <p className="muted">
              {resetMode
                ? 'Enter your email to reset your account password.'
                : register
                ? 'Make room for more wonderful moments.'
                : 'Your next lovely date starts here.'}
            </p>

          </div>

          {resetMode ? (
            <>
              {resetStage === 'request' ? (
                <label>
                  Email
                  <input
                    name="email"
                    type="email"
                    value={form.email}
                    onChange={change}
                    placeholder="you@example.com"
                  />
                </label>
              ) : (
                <>
                  <label>
                    Reset token
                    <input
                      name="resetToken"
                      value={form.resetToken}
                      onChange={change}
                      placeholder="Paste your reset token"
                    />
                  </label>
                  <label>
                    New password
                    <input
                      name="newPassword"
                      type="password"
                      value={form.newPassword}
                      onChange={change}
                      placeholder="At least 8 characters"
                    />
                  </label>
                </>
              )}

              {info && <p className="muted" style={{ fontSize: 13 }}>{info}</p>}
              <div className="err" role="alert">{error}</div>

              <button className="btn" disabled={submitting}>
                {submitting
                  ? 'Please wait…'
                  : resetStage === 'request'
                  ? 'Send Reset Token'
                  : 'Reset Password'}
              </button>

              <button
                type="button"
                className="btn ghost"
                onClick={() => {
                  setResetMode(false);
                  setResetStage('request');
                  setError('');
                  setInfo('');
                }}
              >
                Back to Log In
              </button>
            </>
          ) : (
            <>
              {register && (
                <label>
                  Full Name

                  <input
                    name="name"
                    value={form.name}
                    onChange={change}
                    placeholder="e.g. Linh Nguyễn"
                  />
                </label>
              )}

              <label>
                {register ? 'Email Address' : 'Email'}

                <input
                  name="email"
                  type="email"
                  value={form.email}
                  onChange={change}
                  placeholder="you@example.com"
                />
              </label>

              <label>
                Password

                <input
                  name="password"
                  type="password"
                  value={form.password}
                  onChange={change}
                  placeholder={register ? 'At least 8 characters' : 'Enter your password'}
                />
              </label>

              {register ? (
                <>
                  <label>
                    Confirm Password

                    <input
                      name="confirm"
                      type="password"
                      value={form.confirm}
                      onChange={change}
                      placeholder="Re-enter your password"
                    />
                  </label>

                  <div className="two">

                    <label>
                      Date of Birth (optional)

                      <input
                        name="dob"
                        type="date"
                        value={form.dob}
                        onChange={change}
                      />
                    </label>

                    <label>
                      Gender (optional)

                      <select
                        name="gender"
                        value={form.gender}
                        onChange={change}
                      >
                        <option>Prefer not to say</option>
                        <option>Female</option>
                        <option>Male</option>
                        <option>Other</option>
                      </select>
                    </label>

                  </div>
                </>
              ) : (
                <button
                  type="button"
                  className="link"
                  style={{
                    justifySelf: 'end',
                    fontSize: 13
                  }}
                  onClick={() => {
                    setResetMode(true);
                    setResetStage('request');
                    setError('');
                  }}
                >
                  Forgot Password?
                </button>
              )}

              <div
                className="err"
                role="alert"
              >
                {error}
              </div>

              <button className="btn" disabled={submitting}>
                {submitting
                  ? 'Please wait…'
                  : register
                  ? 'Create Account'
                  : 'Log In'}
              </button>

              {!resetMode && (
                <>
                  <div className="auth-divider" aria-hidden="true">
                    <span>or</span>
                  </div>

                  {googleClientId ? (
                    <div className="google-signin">
                      <div
                        ref={googleButtonRef}
                        className="google-signin-button"
                      />
                    </div>
                  ) : !googleConfigLoading ? (
                    <p className="google-config-note" role="status">
                      Google sign-in needs a client ID. Configure{' '}
                      <code>GOOGLE_CLIENT_ID</code> in <code>server/.env</code>{' '}
                      (and optionally <code>VITE_GOOGLE_CLIENT_ID</code> in{' '}
                      <code>client/.env.local</code>).
                    </p>
                  ) : null}
                </>
              )}

              <p className="center">
                {register ? (
                  <>
                    Already have an account?{' '}
                    <a className="link" href="#login">
                      Log In
                    </a>
                  </>
                ) : (
                  <>
                    Don’t have an account?{' '}
                    <a className="link" href="#register">
                      Sign Up
                    </a>
                  </>
                )}
              </p>
            </>
          )}

        </form>

        <span className="foot">
          Made for little adventures, together. ♡
        </span>

      </div>
    </div>
  );
}
