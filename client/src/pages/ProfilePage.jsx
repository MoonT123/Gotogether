import { useState } from 'react';

import PlaceGrid from '../components/PlaceGrid';
import { isValidEmail, updatePassword } from '../services/authService';

export default function ProfilePage({
  user,
  onUpdate,
  onLogout,
  favoritePlaces,
  favorites,
  isFavorite,
  onToggleFavorite,
  notify
}) {
  const [tab, setTab] = useState('');

  const [name, setName] = useState(user.name || '');
  const [email, setEmail] = useState(user.email || '');
  const [currentPasswordForEmail, setCurrentPasswordForEmail] = useState('');
  const [photo, setPhoto] = useState(user.avatar || user.photo || '');

  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmNewPassword, setConfirmNewPassword] = useState('');

  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  const list = favoritePlaces.slice(0, 3);
  const emailChanged = email.trim().toLowerCase() !== (user.email || '').toLowerCase();

  async function save(e) {
    e.preventDefault();
    setError('');

    if (!name.trim() || !isValidEmail(email)) {
      setError('Enter your name and a valid email.');
      return;
    }

    if (emailChanged && user.hasPassword && !currentPasswordForEmail) {
      setError('Enter your current password to change your email.');
      return;
    }

    const payload = {
      name: name.trim(),
      ...(emailChanged && {
        email: email.trim(),
        ...(currentPasswordForEmail && { currentPassword: currentPasswordForEmail })
      }),
      ...(photo !== (user.avatar || '') && { avatar: photo || null })
    };

    setSaving(true);
    try {
      await onUpdate(payload);
      setCurrentPasswordForEmail('');
      setTab('');
      notify('Profile saved');
    } catch (err) {
      setError(err?.errors?.[0]?.message || err.message || 'Unable to save profile.');
    } finally {
      setSaving(false);
    }
  }

  async function submitPassword(e) {
    e.preventDefault();
    setError('');

    if (user.hasPassword && !currentPassword) {
      setError('Enter your current password.');
      return;
    }
    if (newPassword.length < 8) {
      setError('Use at least 8 characters for the new password.');
      return;
    }
    if (newPassword !== confirmNewPassword) {
      setError('The new passwords do not match.');
      return;
    }

    setSaving(true);
    try {
      await updatePassword(currentPassword, newPassword);
      setCurrentPassword('');
      setNewPassword('');
      setConfirmNewPassword('');
      setTab('');
      notify('Password updated');
    } catch (err) {
      setError(err?.errors?.[0]?.message || err.message || 'Unable to update password.');
    } finally {
      setSaving(false);
    }
  }

  function upload(e) {
    const file = e.target.files?.[0];

    if (!file) return;

    const reader = new FileReader();

    reader.onload = () => {
      const img = new Image();

      img.onload = () => {
        const canvas = document.createElement('canvas');

        canvas.width = canvas.height = 240;

        const size = Math.min(
          img.width,
          img.height
        );

        canvas
          .getContext('2d')
          .drawImage(
            img,
            (img.width - size) / 2,
            (img.height - size) / 2,
            size,
            size,
            0,
            0,
            240,
            240
          );

        setPhoto(
          canvas.toDataURL('image/jpeg', 0.85)
        );
      };

      img.src = reader.result;
    };

    reader.readAsDataURL(file);
  }

  const avatarSrc = photo || user.avatar || user.photo;

  return (
    <div className="wrap page">

      <h1>My Profile</h1>

      <div className="profile">

        <aside className="card panel center">

          <div style={{ justifySelf: 'center' }}>

            <span className="avatar">
              {avatarSrc ? (
                <img src={avatarSrc} alt="Profile" />
              ) : (
                user.name?.[0]?.toUpperCase()
              )}
            </span>

          </div>

          <div style={{ overflowWrap: 'anywhere' }}>

            <h2>{user.name}</h2>

            <p className="muted">
              {user.email}
            </p>

          </div>

          <button
            className="btn"
            onClick={() => {
              setError('');
              setName(user.name || '');
              setEmail(user.email || '');
              setPhoto(user.avatar || '');
              setTab('edit');
            }}
          >
            Edit Profile
          </button>

          <button
            className="btn ghost"
            onClick={() => {
              setError('');
              setTab('pw');
            }}
          >
            Change Password
          </button>

          <a
            className="btn ghost"
            href="#favorites"
          >
            My Favorites
          </a>

          <button
            className="btn ghost"
            onClick={onLogout}
          >
            Log out
          </button>

        </aside>

        {tab === 'edit' ? (
          <form
            className="card panel"
            onSubmit={save}
          >

            <h2>Edit Profile</h2>

            <label>
              Full name

              <input
                value={name}
                onChange={(e) => setName(e.target.value)}
              />
            </label>

            <label>
              Email

              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />
            </label>

            {emailChanged && user.hasPassword && (
              <label>
                Current password (required to change email)
                <input
                  type="password"
                  value={currentPasswordForEmail}
                  onChange={(e) => setCurrentPasswordForEmail(e.target.value)}
                />
              </label>
            )}

            <label>
              Profile photo

              <input
                type="file"
                accept="image/*"
                onChange={upload}
              />
            </label>

            <div className="err">
              {error}
            </div>

            <div className="actions">

              <button className="btn" disabled={saving}>
                {saving ? 'Saving…' : 'Save changes'}
              </button>

              <button
                type="button"
                className="btn ghost"
                onClick={() => {
                  setError('');
                  setTab('');
                }}
              >
                Cancel
              </button>

            </div>

          </form>
        ) : tab === 'pw' ? (
          <form
            className="card panel"
            onSubmit={submitPassword}
          >

            <h2>Change Password</h2>

            {user.hasPassword && (
              <label>
                Current password
                <input
                  type="password"
                  value={currentPassword}
                  onChange={(e) => setCurrentPassword(e.target.value)}
                  required
                />
              </label>
            )}

            <label>
              New password
              <input
                type="password"
                minLength="8"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                placeholder="At least 8 characters"
                required
              />
            </label>

            <label>
              Confirm new password
              <input
                type="password"
                value={confirmNewPassword}
                onChange={(e) => setConfirmNewPassword(e.target.value)}
                required
              />
            </label>

            <div className="err">
              {error}
            </div>

            <div className="actions">

              <button className="btn" disabled={saving}>
                {saving ? 'Updating…' : 'Update password'}
              </button>

              <button
                type="button"
                className="btn ghost"
                onClick={() => {
                  setError('');
                  setTab('');
                }}
              >
                Cancel
              </button>

            </div>

          </form>
        ) : (
          <section className="col">

            <div className="head">

              <h2>My Favorites</h2>

              <a className="link" href="#favorites">
                View all ({favorites.length}) →
              </a>

            </div>

            {list.length ? (
              <PlaceGrid
                places={list}
                favorites={favorites}
                isFavorite={isFavorite}
                onToggleFavorite={onToggleFavorite}
              />
            ) : (
              <div className="card empty">

                <p className="muted">
                  Nothing saved yet.
                </p>

                <a
                  className="btn sm"
                  href="#explore"
                >
                  Explore places
                </a>

              </div>
            )}

          </section>
        )}

      </div>
    </div>
  );
}
