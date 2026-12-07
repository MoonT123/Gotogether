
import { useState } from 'react';

import {
  isValidEmail,
  authenticateDemo
} from '../services/authService';

import {
  scene,
  logo
} from '../utils/illustrations';

import Illustration from '../components/Illustration';

export default function LoginPage({
  register,
  onLogin,
  notify
}) {
  const [error, setError] = useState('');

  const [form, setForm] = useState({
    name: '',
    email: '',
    password: '',
    confirm: '',
    dob: '',
    gender: 'Prefer not to say'
  });

  const change = (e) => {
    setForm((current) => ({
      ...current,
      [e.target.name]: e.target.value
    }));
  };

  function submit(e) {
    e.preventDefault();

    const message =
      register && !form.name.trim()
        ? 'Enter your full name.'
        : !isValidEmail(form.email)
        ? 'Enter an email like you@example.com.'
        : form.password.length < 6
        ? 'Use at least 6 characters for the password.'
        : register && form.password !== form.confirm
        ? 'The two passwords do not match.'
        : '';

    if (message) {
      setError(message);
      return;
    }

    const user = authenticateDemo({
      name: register ? form.name.trim() : undefined,
      email: form.email.trim()
    });

    onLogin(user);

    notify('Welcome, ' + user.name + '!');

    location.hash = 'profile';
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
              {register
                ? 'A little hello. A lovely beginning.'
                : 'Welcome to GoTogether!'}
            </h2>

            <p className="muted">
              {register
                ? 'Make room for more wonderful moments.'
                : 'Your next lovely date starts here.'}
            </p>

          </div>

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
              placeholder="Enter your password"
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
              onClick={() =>
                setError(
                  'Password reset needs a real server, so it is not available in this demo.'
                )
              }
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

          <button className="btn">
            {register ? 'Create Account' : 'Log In'}
          </button>

          {!register && (
            <>
              <div className="center muted">
                or continue with
              </div>

              <button
                type="button"
                className="btn ghost"
                onClick={() => {
                  const user = authenticateDemo({
                    name: 'Linh Nguyễn',
                    email: 'linh@example.com'
                  });

                  onLogin(user);
                  location.hash = 'profile';
                }}
              >
                Continue with Google (demo)
              </button>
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

          <p
            className="center muted"
            style={{ fontSize: 12 }}
          >
            Demo only. Please don’t enter a real password;
            it is never saved or sent.
          </p>

        </form>

        <span className="foot">
          Made for little adventures, together. ♡
        </span>

      </div>
    </div>
  );
}
