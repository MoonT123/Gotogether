
import { art } from '../utils/illustrations';
import { price, stars } from '../data/places';

import Illustration from './Illustration';

export default function PlaceCard({
  place,
  isFavorite,
  onToggleFavorite,
  mode
}) {
  return (
    <article className="card place">

      <div className="pic">
        <a
          href={`#place-${place.id}`}
          aria-label={place.name}
        >
          <Illustration html={art(place)} />
        </a>

        <button
          className="fav"
          data-fav
          aria-pressed={isFavorite}
          aria-label={`${
            isFavorite ? 'Remove' : 'Add'
          } ${place.name} to favorites`}
          onClick={() => onToggleFavorite(place.id)}
        >
          <svg
            viewBox="-18 -18 36 30"
            aria-hidden="true"
          >
            <path d="M0 9C-22-5-13-20 0-9C13-20 22-5 0 9Z" />
          </svg>
        </button>
      </div>

      <div className="body">

        <span className="tag">
          {place.cat}
        </span>

        <h3>
          <a href={`#place-${place.id}`}>
            {place.name}
          </a>
        </h3>

        <span className="muted">
          📍 {place.area}, {place.city}
        </span>

        <div className="row">
          <span>
            <span
              className="stars"
              aria-hidden="true"
            >
              {stars(place.rating)}
            </span>

            {' '}

            <b>{place.rating.toFixed(1)}</b>

            {' '}

            <span className="muted">
              ({place.n})
            </span>
          </span>

          <span className="price">
            {price(place)}
          </span>
        </div>

        <div className="actions">

          <a
            className="btn sm"
            href={`#place-${place.id}`}
          >
            View Details
          </a>

          {mode === 'fav' && (
            <button
              className="btn ghost sm"
              onClick={() => onToggleFavorite(place.id)}
            >
              Remove from Favorites
            </button>
          )}

        </div>
      </div>
    </article>
  );
}
