import { useEffect, useState } from 'react';
import App from '../App.jsx';
import AdminApp from './AdminApp.jsx';

// Chỉ mở khu vực quản trị khi người dùng truy cập route #admin*.
export default function Root() {
  const [hash, setHash] = useState(window.location.hash);
  useEffect(() => {
    const onChange = () => setHash(window.location.hash);
    window.addEventListener('hashchange', onChange);
    return () => window.removeEventListener('hashchange', onChange);
  }, []);
  return hash.startsWith('#admin') ? <AdminApp hash={hash} /> : <App />;
}
