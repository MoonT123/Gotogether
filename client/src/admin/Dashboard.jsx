import useAdminData from './useAdminData';

const COLORS = ['#c65332', '#f5c45e', '#7e8131', '#91572e', '#4f7f8a', '#c9b79c'];
const fmt = (n) => n.toLocaleString('vi-VN');

function BarChart({ data }) {
  const max = Math.max(...data.map((d) => d.value), 1);
  return (
    <div className="adm-bars">
      {data.map((d) => (
        <div key={d.label}>
          <div className="adm-track">
            <div style={{ height: `${(d.value / max) * 100}%` }}><b>{fmt(d.value)}</b></div>
          </div>
          <span>{d.label}</span>
        </div>
      ))}
    </div>
  );
}

function PieChart({ data }) {
  const total = data.reduce((sum, d) => sum + d.value, 0);
  const rest = data.slice(5).reduce((sum, d) => sum + d.value, 0);
  const parts = rest ? [...data.slice(0, 5), { label: 'Còn lại', value: rest }] : data;
  let end = 0;
  const stops = parts.map((d, i) => {
    const start = end;
    end += (d.value / total) * 100;
    return `${COLORS[i]} ${start}% ${end}%`;
  });
  return (
    <div className="adm-pie">
      <div role="img" aria-label="Tỷ lệ quán theo danh mục" style={{ background: `conic-gradient(${stops})` }} />
      <ul>
        {parts.map((d, i) => (
          <li key={d.label}>
            <i style={{ background: COLORS[i] }} />{d.label}
            <b>{fmt(d.value)} ({((d.value / total) * 100).toFixed(1)}%)</b>
          </li>
        ))}
      </ul>
    </div>
  );
}

export default function Dashboard({ onExpired }) {
  const { res, error } = useAdminData('/admin/stats', {}, onExpired);
  if (!res) return <p>{error || 'Đang tải số liệu…'}</p>;
  const { totals, byArea, byCategory } = res.data;
  return (
    <>
      <h1>Tổng quan</h1>
      <dl className="adm-totals">
        {[['Người dùng', totals.users], ['Quán', totals.places], ['Đánh giá', totals.reviews], ['Lượt yêu thích', totals.favorites]].map(([label, n]) => (
          <div key={label}><dt>{label}</dt><dd>{fmt(n)}</dd></div>
        ))}
      </dl>
      <div className="adm-charts">
        <section><h2>Số quán theo khu vực (tối đa 8)</h2>{byArea.length ? <BarChart data={byArea} /> : <p>Chưa có quán nào.</p>}</section>
        <section><h2>Tỷ lệ quán theo danh mục</h2>{byCategory.length ? <PieChart data={byCategory} /> : <p>Chưa có quán nào.</p>}</section>
      </div>
    </>
  );
}
