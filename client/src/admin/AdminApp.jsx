import { useCallback, useEffect, useState } from 'react';
import * as api from '../services/api';
import Dashboard from './Dashboard';
import { Places, Users, Reviews } from './Manage';
import './admin.css';

const TABS = [['admin', 'Tổng quan'], ['admin-places', 'Quán'], ['admin-users', 'Người dùng'], ['admin-reviews', 'Đánh giá']];
const PAGES = { 'admin-places': Places, 'admin-users': Users, 'admin-reviews': Reviews };

export default function AdminApp({ hash }) {
  const [admin, setAdmin] = useState(null);
  const [checking, setChecking] = useState(Boolean(api.getToken()));
  const [error, setError] = useState('');
  const route = hash.startsWith('#admin') ? hash.slice(1) : 'admin';
  const Page = PAGES[route] || Dashboard;

  const signOut = useCallback((message = '') => {
    api.logout().catch(() => api.setToken(null));
    setAdmin(null);
    setError(message);
  }, []);

  const accept = useCallback((user) => {
    if (user.role !== 'admin') { setAdmin(null); setError('Tài khoản này không có quyền quản trị.'); return; }
    localStorage.removeItem('gotogether_user'); // tránh giữ dữ liệu demo cũ
    setError('');
    setAdmin(user);
  }, [signOut]);

  useEffect(() => {
    if (!api.getToken()) return;
    api.getMe().then(accept, () => signOut('Phiên đã hết hạn hoặc không kết nối được máy chủ.'))
      .finally(() => setChecking(false));
  }, [accept, signOut]);

  async function submit(e) {
    e.preventDefault();
    const { email, password } = Object.fromEntries(new FormData(e.target));
    try {
      accept(await api.login(email, password));
      window.location.hash = 'admin';
    } catch (err) {
      setError(err.status ? err.message : 'Không kết nối được máy chủ.');
    }
  }

  if (checking) return <p className="adm-login">Đang kiểm tra quyền…</p>;

  if (!admin) return (
    <div className="adm-login">
      <form onSubmit={submit}>
        <h1>Quản trị GoTogether</h1>
        <label>Email<input name="email" type="email" required /></label>
        <label>Mật khẩu<input name="password" type="password" required /></label>
        <p role="alert" className="adm-error">{error}</p>
        <button className="adm-primary">Đăng nhập</button>
        <a href="#home">Về trang người dùng</a>
      </form>
    </div>
  );

  return (
    <div className="adm">
      <aside>
        <strong>GoTogether Admin</strong>
        {TABS.map(([id, label]) => (
          <a key={id} href={`#${id}`} aria-current={route === id ? 'page' : undefined}>{label}</a>
        ))}
        <span>{admin.email}</span>
        <button onClick={() => { signOut(); window.location.hash = 'home'; }}>Đăng xuất</button>
      </aside>
      <main><Page key={route} onExpired={signOut} /></main>
    </div>
  );
}
