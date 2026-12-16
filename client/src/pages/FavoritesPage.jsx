import { Heart } from 'lucide-react';

import PlaceGrid from '../components/PlaceGrid';

export default function FavoritesPage({
  user,
  loading,
  favoritePlaces: list,
  favorites,
  isFavorite,
  onToggleFavorite
}) {
  if (!user) {
    return (
      <div className="wrap page">

        <div className="page-head">
          <h1>Địa điểm yêu thích</h1>

          <p className="muted">
            Đăng nhập để xem và lưu những nơi hai bạn muốn đến.
          </p>
        </div>

        <div className="card empty">

          <Heart size={34} strokeWidth={1.5} aria-hidden="true" />

          <h2>Đăng nhập để lưu địa điểm</h2>

          <p className="muted">
            Danh sách yêu thích được lưu vào tài khoản GoTogether của bạn.
          </p>

          <a className="btn" href="#login">
            Đăng nhập
          </a>

        </div>

      </div>
    );
  }

  return (
    <div className="wrap page">

      <div className="page-head">
        <h1>Địa điểm yêu thích</h1>

        <p className="muted">
          {list.length
            ? `Đã lưu ${list.length} địa điểm cho những buổi hẹn sắp tới.`
            : loading
              ? 'Đang tải địa điểm yêu thích…'
              : 'Những địa điểm bạn đã lưu sẽ xuất hiện ở đây.'}
        </p>
      </div>

      {list.length ? (
        <PlaceGrid
          places={list}
          favorites={favorites}
          isFavorite={isFavorite}
          onToggleFavorite={onToggleFavorite}
          mode="fav"
        />
      ) : loading ? null : (
        <div className="card empty">

          <Heart size={34} strokeWidth={1.5} aria-hidden="true" />

          <h2>Bạn chưa lưu địa điểm nào</h2>

          <p className="muted">
            Nhấn biểu tượng trái tim ở địa điểm bất kỳ để lưu lại.
          </p>

          <a className="btn" href="#explore">
            Khám phá địa điểm
          </a>

        </div>
      )}

    </div>
  );
}