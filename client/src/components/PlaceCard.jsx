import { art } from '../utils/illustrations';
import { categoryLabel, placeLabel, price, stars } from '../data/places';
import { motion, useReducedMotion } from 'framer-motion';

import Illustration from './Illustration';

export default function PlaceCard({
  place,
  isFavorite,
  onToggleFavorite,
  mode,
  index = 0
}) {
  const reduceMotion = useReducedMotion();
  const entrance = reduceMotion
    ? {}
    : {
        initial: { opacity: 0, y: 22 },
        animate: { opacity: 1, y: 0 },
        transition: {
          duration: 0.48,
          delay: Math.min(index * 0.07, 0.35),
          ease: [0.22, 1, 0.36, 1]
        }
      };

  return (
    <motion.article
      className="card place"
      {...entrance}
      whileHover={
        reduceMotion
          ? undefined
          : {
              y: -6,
              transition: { duration: 0.22, ease: [0.22, 1, 0.36, 1] }
            }
      }
    >

      <div className="pic">
        <a
          href={`#place-${place.id}`}
          aria-label={place.name}
        >
          <Illustration
            html={art(place)}
            className="place-illustration"
          />
        </a>

        <motion.button
          className="fav"
          data-fav
          aria-pressed={isFavorite}
          aria-label={`${
            isFavorite ? 'Bỏ' : 'Thêm'
          } ${place.name} ${isFavorite ? 'khỏi' : 'vào'} mục yêu thích`}
          onClick={() => onToggleFavorite(place)}
          whileTap={reduceMotion ? undefined : { scale: 0.86 }}
        >
          <svg
            viewBox="-18 -18 36 30"
            aria-hidden="true"
          >
            <path d="M0 9C-22-5-13-20 0-9C13-20 22-5 0 9Z" />
          </svg>
        </motion.button>
      </div>

      <div className="body">

        <span className="tag">
          {categoryLabel(place.cat)}
        </span>

        <h3>
          <a href={`#place-${place.id}`}>
            {place.name}
          </a>
        </h3>

        <span className="muted">
          📍 {placeLabel(place.area)}, {placeLabel(place.city)}
        </span>

        {place.distanceKm != null && (
          <span className="distance">
            {place.distanceLabel || 'Cách bạn'} {Number(place.distanceKm).toFixed(1)} km
          </span>
        )}

        <div className="row">
          {place.n > 0 && place.rating > 0 ? (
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
          ) : (
            <span className="muted">
              Chưa có đánh giá
            </span>
          )}

          {!place.hidePrice && (
            <span className="price">
              {price(place)}
            </span>
          )}
        </div>

        {place.note && <b>{place.note}</b>}

        <div className="actions">

          <a
            className="btn sm"
            href={`#place-${place.id}`}
          >
            Xem chi tiết
          </a>

          {mode === 'fav' && (
            <button
              className="btn ghost sm"
              onClick={() => onToggleFavorite(place)}
            >
              Bỏ khỏi mục yêu thích
            </button>
          )}

        </div>
      </div>
    </motion.article>
  );
}