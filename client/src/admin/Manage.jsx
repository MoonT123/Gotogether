import { useEffect, useState } from 'react';
import { getCategories } from '../services/api';
import useAdminData from './useAdminData';

const FIELDS = [['name', 'Tên quán'], ['category', 'Danh mục'], ['city', 'Thành phố'], ['area', 'Khu vực'], ['address', 'Địa chỉ'],
  ['description', 'Mô tả'], ['openingHours', 'Giờ mở cửa'], ['priceMin', 'Giá từ (đ)'], ['priceMax', 'Giá đến (đ)'],
  ['lat', 'Vĩ độ (không bắt buộc)'], ['lng', 'Kinh độ (không bắt buộc)']];
const NUMBERS = new Set(['priceMin', 'priceMax', 'lat', 'lng']);
const COORDINATES = new Set(['lat', 'lng']);
const date = (s) => new Date(s).toLocaleDateString('vi-VN');

function Table({ title, error, head, children }) {
  return (
    <>
      <h1>{title}</h1>
      <p role="alert" className="adm-error">{error}</p>
      <div className="adm-scroll">
        <table>
          <thead><tr>{head.map((h) => <th key={h}>{h}</th>)}</tr></thead>
          <tbody>{children}</tbody>
        </table>
      </div>
    </>
  );
}

export function Places({ onExpired }) {
  const [query, setQuery] = useState({ q: '', page: 1, limit: 20, sort: 'newest' });
  const [editing, setEditing] = useState(null); // null: đóng, {}: thêm mới
  const { res, error, act } = useAdminData('/places', query, onExpired);
  const pages = res?.meta?.totalPages || 1;
  const [categories, setCategories] = useState([]);
  useEffect(() => { getCategories().then((json) => setCategories(json.data.map((c) => c.name)), () => {}); }, []);

  async function save(e) {
    e.preventDefault();
    const body = {};
    for (const [key, value] of new FormData(e.target)) {
      // Khi sửa, chỉ gửi ô đã thay đổi
      if (value !== '' && value !== String(editing[key] ?? '')) body[key] = NUMBERS.has(key) ? Number(value) : value;
    }
    if (!Object.keys(body).length) return setEditing(null);
    const ok = await act(editing.id ? `/places/${editing.id}` : '/places', { method: editing.id ? 'PATCH' : 'POST', body });
    if (ok) setEditing(null);
  }

  return (
    <>
      <div className="adm-tools">
        <input aria-label="Tìm quán" placeholder="Tìm quán…" value={query.q} onChange={(e) => setQuery({ ...query, q: e.target.value, page: 1 })} />
        <button className="adm-primary" onClick={() => setEditing({})}>Thêm quán</button>
      </div>
      {editing && (
        <form key={editing.id || 'new'} className="adm-form" onSubmit={save}>
          {FIELDS.map(([key, label]) => (
            <label key={key}>{label}
              {key === 'category' && categories.length ? (
                <select name={key} defaultValue={editing[key] ?? ''} required>
                  <option value="" disabled>Chọn danh mục</option>
                  {categories.map((name) => <option key={name}>{name}</option>)}
                </select>
              ) : (
                <input name={key} type={NUMBERS.has(key) ? 'number' : 'text'} min={COORDINATES.has(key) ? undefined : 0}
                  step={COORDINATES.has(key) ? 'any' : undefined} defaultValue={editing[key] ?? ''} required={!editing.id && !COORDINATES.has(key)} />
              )}
            </label>
          ))}
          <button className="adm-primary">Lưu quán</button>
          <button type="button" onClick={() => setEditing(null)}>Hủy</button>
        </form>
      )}
      <Table title="Quản lý quán" error={error} head={['Tên', 'Danh mục', 'Khu vực', 'Điểm', '']}>
        {res?.data.map((p) => (
          <tr key={p.id}>
            <td>{p.name}</td><td>{p.category}</td><td>{p.area}</td><td>{p.rating}</td>
            <td>
              <button onClick={() => { setEditing(p); window.scrollTo(0, 0); }}>Sửa</button>
              <button onClick={() => window.confirm(`Xóa "${p.name}"? Đánh giá và lượt yêu thích của quán cũng bị xóa.`) && act(`/places/${p.id}`, { method: 'DELETE' })}>Xóa</button>
            </td>
          </tr>
        ))}
      </Table>
      <div className="adm-tools">
        <button disabled={query.page <= 1} onClick={() => setQuery({ ...query, page: query.page - 1 })}>Trang trước</button>
        <span>Trang {query.page}/{pages}</span>
        <button disabled={query.page >= pages} onClick={() => setQuery({ ...query, page: query.page + 1 })}>Trang sau</button>
      </div>
    </>
  );
}

export function Users({ onExpired }) {
  const { res, error } = useAdminData('/admin/users', {}, onExpired);
  return (
    <Table title="Người dùng" error={error} head={['Tên', 'Email', 'Vai trò', 'Đánh giá', 'Ngày tạo']}>
      {res?.data.map((u) => (
        <tr key={u.id}><td>{u.name}</td><td>{u.email}</td><td>{u.role === 'admin' ? 'Quản trị' : 'Người dùng'}</td><td>{u.reviews}</td><td>{date(u.createdAt)}</td></tr>
      ))}
    </Table>
  );
}

export function Reviews({ onExpired }) {
  const { res, error, act } = useAdminData('/admin/reviews', {}, onExpired);
  return (
    <Table title="Kiểm duyệt đánh giá" error={error} head={['Quán', 'Người viết', 'Sao', 'Nội dung', '']}>
      {res?.data.map((r) => (
        <tr key={r.id}>
          <td>{r.place}</td><td>{r.author}</td><td>{r.rating}</td><td>{r.comment}</td>
          <td><button onClick={() => window.confirm('Xóa đánh giá này?') && act(`/reviews/${r.id}`, { method: 'DELETE' })}>Xóa</button></td>
        </tr>
      ))}
      {res && !res.data.length && <tr><td colSpan="5">Chưa có đánh giá nào.</td></tr>}
    </Table>
  );
}
