import { useEffect, useRef, useState } from 'react';
import { isValidEmail } from '../services/authService.js';
import { forgotPassword, resetPassword } from '../services/api.js';
import { scene, logo } from '../utils/illustrations.js';
import Illustration from '../components/Illustration.jsx';

const GOOGLE_CLIENT_ID = import.meta.env.VITE_GOOGLE_CLIENT_ID || '';

export default function LoginPage({ register, onLogin, onGoogleLogin, notify }) {
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [mode, setMode] = useState('form');
  const [notice, setNotice] = useState('');
  const [resetToken, setResetToken] = useState('');
  const [resetEmail, setResetEmail] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [googleReady, setGoogleReady] = useState(false);
  const googleButtonRef = useRef(null);
  const [form, setForm] = useState({
    name: '', email: '', password: '', confirm: '', dob: '', gender: 'Prefer not to say'
  });

  useEffect(() => {
    if (!GOOGLE_CLIENT_ID) return;
    const initialize = () => {
      if (!window.google?.accounts?.id) return;
      window.google.accounts.id.initialize({
        client_id: GOOGLE_CLIENT_ID,
        callback: async ({ credential }) => {
          setBusy(true); setError('');
          try {
            const user = await onGoogleLogin(credential);
            notify(`Welcome, ${user.name}!`);
            window.location.hash = 'profile';
          } catch (err) {
            setError(err.message || 'Google sign-in failed.');
          } finally { setBusy(false); }
        }
      });
      if (googleButtonRef.current) {
        googleButtonRef.current.innerHTML = '';
        window.google.accounts.id.renderButton(googleButtonRef.current, {
          type: 'standard',
          theme: 'outline',
          size: 'large',
          text: 'continue_with',
          shape: 'rectangular',
          width: 320,
          logo_alignment: 'left'
        });
      }
      setGoogleReady(true);
    };
    if (window.google?.accounts?.id) { initialize(); return; }
    const script = document.querySelector('script[data-google-identity]') || document.createElement('script');
    script.src = 'https://accounts.google.com/gsi/client';
    script.async = true; script.defer = true; script.dataset.googleIdentity = 'true';
    script.onload = initialize;
    if (!script.parentNode) document.head.appendChild(script);
  }, [register, onGoogleLogin, notify]);

  const change = (e) => setForm((current) => ({ ...current, [e.target.name]: e.target.value }));

  async function submit(e) {
    e.preventDefault(); setError('');
    const message = register && !form.name.trim() ? 'Enter your full name.'
      : !isValidEmail(form.email) ? 'Enter a valid email address.'
      : form.password.length < 8 ? 'Use at least 8 characters for the password.'
      : register && form.password !== form.confirm ? 'The two passwords do not match.' : '';
    if (message) { setError(message); return; }
    setBusy(true);
    try {
      const user = await onLogin({
        name: form.name.trim(), email: form.email.trim(), password: form.password,
        confirmPassword: form.confirm, dateOfBirth: form.dob || undefined,
        gender: form.gender || undefined
      }, register);
      notify(`${register ? 'Account created. Welcome' : 'Welcome'}, ${user.name}!`);
      window.location.hash = 'profile';
    } catch (err) {
      setError(err.message || 'Unable to sign in. Please try again.');
    } finally { setBusy(false); }
  }

  async function requestReset(e) {
    e.preventDefault(); setError(''); setNotice('');
    if (!isValidEmail(resetEmail)) { setError('Enter a valid email address.'); return; }
    setBusy(true);
    try {
      const result = await forgotPassword(resetEmail);
      const token = result?.data?.devResetToken;
      if (token) {
        setResetToken(token); setMode('reset');
        setNotice('Development reset token generated. Copy it into the token field below.');
      } else {
        setNotice('The request was accepted. Production email delivery is not configured yet; a mail provider must be connected before users can receive reset links.');
      }
    } catch (err) { setError(err.message || 'Could not request a password reset.'); }
    finally { setBusy(false); }
  }

  async function completeReset(e) {
    e.preventDefault(); setError('');
    if (!resetToken.trim() || newPassword.length < 8) { setError('Enter a valid reset token and a password of at least 8 characters.'); return; }
    setBusy(true);
    try {
      await resetPassword(resetToken.trim(), newPassword);
      const user = await onLogin({ email: resetEmail, password: newPassword }, false);
      notify(`Password reset successfully. Welcome, ${user.name}!`);
      window.location.hash = 'profile';
    } catch (err) { setError(err.message || 'Password reset failed.'); }
    finally { setBusy(false); }
  }

  return (
    <div className="auth">
      <Illustration html={scene()} className="scene-holder" />
      <div className="wrap">
        <form className="card" onSubmit={mode === 'form' ? submit : mode === 'forgot' ? requestReset : completeReset} noValidate>
          <div className="center">
            <span className="logo"><Illustration html={logo} />GoTogether</span>
            <h2 style={{ fontSize: '1.4rem', marginTop: 6 }}>
              {mode === 'forgot' ? 'Reset your password' : mode === 'reset' ? 'Choose a new password' : register ? 'A little hello. A lovely beginning.' : 'Welcome to GoTogether!'}
            </h2>
            <p className="muted">
              {mode === 'form' ? (register ? 'Make room for more wonderful moments.' : 'Your next lovely date starts here.') : 'We’ll help you get back to your account.'}
            </p>
          </div>

          {mode === 'form' && <>
            {register && <label>Full Name<input name="name" value={form.name} onChange={change} placeholder="e.g. Linh Nguyễn" autoComplete="name" /></label>}
            <label>Email<input name="email" type="email" value={form.email} onChange={change} placeholder="you@example.com" autoComplete="email" /></label>
            <label>Password<input name="password" type="password" value={form.password} onChange={change} placeholder="At least 8 characters" autoComplete={register ? 'new-password' : 'current-password'} /></label>
            {register ? <>
              <label>Confirm Password<input name="confirm" type="password" value={form.confirm} onChange={change} placeholder="Re-enter your password" autoComplete="new-password" /></label>
              <div className="two">
                <label>Date of Birth (optional)<input name="dob" type="date" value={form.dob} onChange={change} /></label>
                <label>Gender (optional)<select name="gender" value={form.gender} onChange={change}><option>Prefer not to say</option><option>Female</option><option>Male</option><option>Other</option></select></label>
              </div>
            </> : <button type="button" className="link" style={{ justifySelf: 'end', fontSize: 13 }} onClick={() => { setMode('forgot'); setResetEmail(form.email); setError(''); }}>Forgot Password?</button>}
            <div className="err" role="alert">{error}</div>
            <button className="btn" disabled={busy}>{busy ? 'Please wait…' : register ? 'Create Account' : 'Log In'}</button>
            <div className="center muted">{register ? 'or sign up with' : 'or continue with'}</div>
            {GOOGLE_CLIENT_ID ? (
              <div className="google-signin" aria-label="Continue with Google">
                <div ref={googleButtonRef} />
                {!googleReady && <p className="center muted" style={{ fontSize: 12 }}>Loading Google sign-in…</p>}
              </div>
            ) : (
              <p className="center muted" style={{ fontSize: 12 }}>Google sign-in is not configured. Add the same OAuth Client ID to client/.env and server/.env.</p>
            )}
            <p className="center">{register ? <>Already have an account? <a className="link" href="#login">Log In</a></> : <>Don’t have an account? <a className="link" href="#register">Sign Up</a></>}</p>
          </>}

          {mode === 'forgot' && <>
            <label>Email<input type="email" value={resetEmail} onChange={(e) => setResetEmail(e.target.value)} placeholder="you@example.com" /></label>
            {notice && <p className="muted" role="status">{notice}</p>}
            <div className="err" role="alert">{error}</div>
            <button className="btn" disabled={busy}>{busy ? 'Please wait…' : 'Send reset instructions'}</button>
            <button type="button" className="btn ghost" onClick={() => { setMode('form'); setError(''); }}>Back to Login</button>
          </>}

          {mode === 'reset' && <>
            {notice && <p className="muted" role="status">{notice}</p>}
            <label>Reset Token<input value={resetToken} onChange={(e) => setResetToken(e.target.value)} autoComplete="one-time-code" /></label>
            <label>New Password<input type="password" value={newPassword} onChange={(e) => setNewPassword(e.target.value)} autoComplete="new-password" /></label>
            <div className="err" role="alert">{error}</div>
            <button className="btn" disabled={busy}>{busy ? 'Please wait…' : 'Reset Password'}</button>
            <button type="button" className="btn ghost" onClick={() => { setMode('form'); setError(''); }}>Back to Login</button>
          </>}

          <p className="center"><a className="link" href="#admin">Đăng nhập quản trị</a></p>
          <p className="center muted" style={{ fontSize: 12 }}>Your password is sent securely to the GoTogether authentication server and is never stored in browser profile data.</p>
        </form>
        <span className="foot">Made for little adventures, together. ♡</span>
      </div>
    </div>
  );
}
