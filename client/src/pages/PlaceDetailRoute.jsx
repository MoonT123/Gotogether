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
        ← Back to Explore
      </a>

      {loading ? (
        <p className="muted">Loading place…</p>
      ) : (
        <div className="card empty">
          <h2>Place not found</h2>

          <p className="muted">
            {error || 'This place does not exist any more.'}
          </p>

          <a className="btn" href="#explore">
            Explore places
          </a>
        </div>
      )}
    </div>
  );
}