import { emptyArt } from '../utils/illustrations';

import Illustration from '../components/Illustration';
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

        <div>
          <h1>My Favorites</h1>

          <p className="muted">
            Log in to view and save your favorite date spots.
          </p>
        </div>

        <div className="card empty">

          <Illustration html={emptyArt} />

          <h2>Log in to save places</h2>

          <p className="muted">
            Your favorites are saved to your GoTogether account.
          </p>

          <a className="btn" href="#login">
            Log In
          </a>

        </div>

      </div>
    );
  }

  return (
    <div className="wrap page">

      <div>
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

          <Illustration html={emptyArt} />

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