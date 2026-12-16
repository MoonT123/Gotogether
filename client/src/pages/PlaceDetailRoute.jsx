import { usePlace } from '../hooks/useCatalogue';

import DetailPage from './DetailPage';

export default function PlaceDetailRoute({ id, isFavorite, ...props }) {
  const { data: place, loading, error } = usePlace(id);

  if (place) {
    return (
      <DetailPage
        place={place}
        isFavorite={isFavorite(place.id)}
        isPlaceFavorite={isFavorite}
        {...props}
      />
    );
  }

  return (
    <div className="wrap page">
      <a className="link" href="#explore">
        ← Quay lại khám phá
      </a>

      {loading ? (
        <p className="muted">Đang tải địa điểm…</p>
      ) : (
        <div className="card empty">
          <h2>Không tìm thấy địa điểm</h2>

          <p className="muted">
            {error || 'Địa điểm này không còn tồn tại.'}
          </p>

          <a className="btn" href="#explore">
            Khám phá địa điểm
          </a>
        </div>
      )}
    </div>
  );
}