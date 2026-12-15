import { useState } from 'react';
import { changePassword } from '../services/api.js';

import { usePlacesByIds } from '../hooks/useCatalogue';

import PlaceGrid from '../components/PlaceGrid';

export default function ProfilePage({
  user,
  onUpdate,
  onLogout,
  favorites,
  isFavorite,
  onToggleFavorite,
  notify
}) {
  const [tab, setTab] = useState('');

  const [name, setName] = useState(user.name);
  const [email, setEmail] = useState(user.email);

  const [error, setError] = useState('');
  const [photo, setPhoto] = useState(user.avatar || user.photo || '');
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');

  const { places: list } = usePlacesByIds(favorites.slice(0, 3));

  async function save(e) {
    e.preventDefault();
    if (!name.trim()) { setError('Enter your name.'); return; }
    try {
      await onUpdate({ name: name.trim(), avatar: photo || null });
      setTab('');
      notify('Profile saved');
    } catch (err) { setError(err.message || 'Could not save your profile.'); }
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

  return (
    <div className="wrap page">

      <h1>My Profile</h1>

      <div className="profile">

        <aside className="card panel center">

          <div style={{ justifySelf: 'center' }}>

            <span className="avatar">
              {photo ? (
                <img src={photo} alt="Profile" />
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
            onClick={() => setTab('edit')}
          >
            Edit Profile
          </button>

          <button
            className="btn ghost"
            onClick={() => setTab('pw')}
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
            Logout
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
                readOnly
                aria-readonly="true"
              />
            </label>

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

              <button className="btn">
                Save changes
              </button>

              <button
                type="button"
                className="btn ghost"
                onClick={() => setTab('')}
              >
                Cancel
              </button>

            </div>

          </form>
        ) : tab === 'pw' ? (
          <form
            className="card panel"
            onSubmit={(e) => {
              e.preventDefault();
              setError('');
              if (newPassword.length < 8 || newPassword !== confirmPassword) {
                setError('Use at least 8 characters and make sure the passwords match.');
                return;
              }
              changePassword(currentPassword || undefined, newPassword)
                .then(() => { setCurrentPassword(''); setNewPassword(''); setConfirmPassword(''); setTab(''); notify('Password changed successfully'); })
                .catch((err) => setError(err.message || 'Could not change password.'));
            }}
          >

            <h2>Change Password</h2>

            <p className="muted">Your new password must contain at least 8 characters.</p>
            <label>Current Password (required for password accounts)<input type="password" value={currentPassword} onChange={(e) => setCurrentPassword(e.target.value)} autoComplete="current-password" /></label>
            <label>New Password<input type="password" value={newPassword} onChange={(e) => setNewPassword(e.target.value)} autoComplete="new-password" /></label>
            <label>Confirm New Password<input type="password" value={confirmPassword} onChange={(e) => setConfirmPassword(e.target.value)} autoComplete="new-password" /></label>
            <div className="err" role="alert">{error}</div>

            <div className="actions">

              <button className="btn">
                Update password
              </button>

              <button
                type="button"
                className="btn ghost"
                onClick={() => setTab('')}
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