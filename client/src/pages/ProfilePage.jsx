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
    if (!name.trim()) { setError('Vui lòng nhập tên của bạn.'); return; }
    try {
      await onUpdate({ name: name.trim(), avatar: photo || null });
      setTab('');
      notify('Đã lưu hồ sơ');
    } catch (err) { setError(err.message || 'Không thể lưu hồ sơ.'); }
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

      <h1>Hồ sơ của tôi</h1>

      <div className="profile">

        <aside className="card panel center">

          <div style={{ justifySelf: 'center' }}>

            <span className="avatar">
              {photo ? (
                <img src={photo} alt="Ảnh đại diện" />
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
            Chỉnh sửa hồ sơ
          </button>

          <button
            className="btn ghost"
            onClick={() => setTab('pw')}
          >
            Đổi mật khẩu
          </button>

          <a
            className="btn ghost"
            href="#favorites"
          >
            Địa điểm yêu thích
          </a>

          <button
            className="btn ghost"
            onClick={onLogout}
          >
            Đăng xuất
          </button>

        </aside>

        {tab === 'edit' ? (
          <form
            className="card panel"
            onSubmit={save}
          >

            <h2>Chỉnh sửa hồ sơ</h2>

            <label>
              Họ và tên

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
              Ảnh đại diện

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
                Lưu thay đổi
              </button>

              <button
                type="button"
                className="btn ghost"
                onClick={() => setTab('')}
              >
                Hủy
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
                setError('Mật khẩu cần có ít nhất 8 ký tự và hai mật khẩu phải khớp.');
                return;
              }
              changePassword(currentPassword || undefined, newPassword)
                .then(() => { setCurrentPassword(''); setNewPassword(''); setConfirmPassword(''); setTab(''); notify('Đã đổi mật khẩu'); })
                .catch((err) => setError(err.message || 'Không thể đổi mật khẩu.'));
            }}
          >

            <h2>Đổi mật khẩu</h2>

            <p className="muted">Mật khẩu mới cần có ít nhất 8 ký tự.</p>
            <label>Mật khẩu hiện tại (bắt buộc với tài khoản dùng mật khẩu)<input type="password" value={currentPassword} onChange={(e) => setCurrentPassword(e.target.value)} autoComplete="current-password" /></label>
            <label>Mật khẩu mới<input type="password" value={newPassword} onChange={(e) => setNewPassword(e.target.value)} autoComplete="new-password" /></label>
            <label>Xác nhận mật khẩu mới<input type="password" value={confirmPassword} onChange={(e) => setConfirmPassword(e.target.value)} autoComplete="new-password" /></label>
            <div className="err" role="alert">{error}</div>

            <div className="actions">

              <button className="btn">
                Cập nhật mật khẩu
              </button>

              <button
                type="button"
                className="btn ghost"
                onClick={() => setTab('')}
              >
                Hủy
              </button>

            </div>

          </form>
        ) : (
          <section className="col">

            <div className="head">

              <h2>Địa điểm yêu thích</h2>

              <a className="link" href="#favorites">
                Xem tất cả ({favorites.length}) →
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
                  Chưa có địa điểm nào được lưu.
                </p>

                <a
                  className="btn sm"
                  href="#explore"
                >
                  Khám phá địa điểm
                </a>

              </div>
            )}

          </section>
        )}

      </div>
    </div>
  );
}