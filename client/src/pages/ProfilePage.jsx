import { useState } from 'react';

<<<<<<< HEAD
import PlaceGrid from '../components/PlaceGrid';
import { isValidEmail, updatePassword } from '../services/authService';
=======
import { usePlacesByIds } from '../hooks/useCatalogue';

import PlaceGrid from '../components/PlaceGrid';
>>>>>>> 7f1c4ffe817425cdbbb00106327b4d01ec2ba0b2

export default function ProfilePage({
  user,
  onUpdate,
  onLogout,
<<<<<<< HEAD
  favoritePlaces,
=======
>>>>>>> 7f1c4ffe817425cdbbb00106327b4d01ec2ba0b2
  favorites,
  isFavorite,
  onToggleFavorite,
  notify
}) {
  const [tab, setTab] = useState('');

<<<<<<< HEAD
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
=======
  const [name, setName] = useState(user.name);
  const [email, setEmail] = useState(user.email);

  const [error, setError] = useState('');
  const [photo, setPhoto] = useState(user.photo || '');

  const { places: list } = usePlacesByIds(favorites.slice(0, 3));

  function save(e) {
    e.preventDefault();

    if (
      !name.trim() ||
      !/^\S+@\S+\.\S+$/.test(email)
    ) {
>>>>>>> 7f1c4ffe817425cdbbb00106327b4d01ec2ba0b2
      setError('Enter your name and a valid email.');
      return;
    }

<<<<<<< HEAD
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
=======
    const updated = {
      ...user,
      name: name.trim(),
      email: email.trim(),
      ...(photo && { photo })
    };

    onUpdate(updated);

    setTab('');

    notify('Profile saved');
>>>>>>> 7f1c4ffe817425cdbbb00106327b4d01ec2ba0b2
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

<<<<<<< HEAD
  const avatarSrc = photo || user.avatar || user.photo;

=======
>>>>>>> 7f1c4ffe817425cdbbb00106327b4d01ec2ba0b2
  return (
    <div className="wrap page">

      <h1>My Profile</h1>

      <div className="profile">

        <aside className="card panel center">

          <div style={{ justifySelf: 'center' }}>

            <span className="avatar">
<<<<<<< HEAD
              {avatarSrc ? (
                <img src={avatarSrc} alt="Profile" />
=======
              {photo ? (
                <img src={photo} alt="Profile" />
>>>>>>> 7f1c4ffe817425cdbbb00106327b4d01ec2ba0b2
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
<<<<<<< HEAD
            onClick={() => {
              setError('');
              setName(user.name || '');
              setEmail(user.email || '');
              setPhoto(user.avatar || '');
              setTab('edit');
            }}
=======
            onClick={() => setTab('edit')}
>>>>>>> 7f1c4ffe817425cdbbb00106327b4d01ec2ba0b2
          >
            Edit Profile
          </button>

          <button
            className="btn ghost"
<<<<<<< HEAD
            onClick={() => {
              setError('');
              setTab('pw');
            }}
=======
            onClick={() => setTab('pw')}
>>>>>>> 7f1c4ffe817425cdbbb00106327b4d01ec2ba0b2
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
<<<<<<< HEAD
            Log out
=======
            Logout
>>>>>>> 7f1c4ffe817425cdbbb00106327b4d01ec2ba0b2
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

<<<<<<< HEAD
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

=======
>>>>>>> 7f1c4ffe817425cdbbb00106327b4d01ec2ba0b2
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

<<<<<<< HEAD
              <button className="btn" disabled={saving}>
                {saving ? 'Saving…' : 'Save changes'}
=======
              <button className="btn">
                Save changes
>>>>>>> 7f1c4ffe817425cdbbb00106327b4d01ec2ba0b2
              </button>

              <button
                type="button"
                className="btn ghost"
<<<<<<< HEAD
                onClick={() => {
                  setError('');
                  setTab('');
                }}
=======
                onClick={() => setTab('')}
>>>>>>> 7f1c4ffe817425cdbbb00106327b4d01ec2ba0b2
              >
                Cancel
              </button>

            </div>

          </form>
        ) : tab === 'pw' ? (
          <form
            className="card panel"
<<<<<<< HEAD
            onSubmit={submitPassword}
=======
            onSubmit={(e) => {
              e.preventDefault();
              setTab('');
              notify('Password form checked (demo)');
            }}
>>>>>>> 7f1c4ffe817425cdbbb00106327b4d01ec2ba0b2
          >

            <h2>Change Password</h2>

<<<<<<< HEAD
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
=======
            <p className="muted">
              Demo form. Nothing you type here is saved.
            </p>

            <label>
              Current password
              <input type="password" required />
            </label>
>>>>>>> 7f1c4ffe817425cdbbb00106327b4d01ec2ba0b2

            <label>
              New password
              <input
                type="password"
<<<<<<< HEAD
                minLength="8"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                placeholder="At least 8 characters"
=======
                minLength="6"
>>>>>>> 7f1c4ffe817425cdbbb00106327b4d01ec2ba0b2
                required
              />
            </label>

            <label>
              Confirm new password
<<<<<<< HEAD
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
=======
              <input type="password" required />
            </label>

            <div className="actions">

              <button className="btn">
                Update password
>>>>>>> 7f1c4ffe817425cdbbb00106327b4d01ec2ba0b2
              </button>

              <button
                type="button"
                className="btn ghost"
<<<<<<< HEAD
                onClick={() => {
                  setError('');
                  setTab('');
                }}
=======
                onClick={() => setTab('')}
>>>>>>> 7f1c4ffe817425cdbbb00106327b4d01ec2ba0b2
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
