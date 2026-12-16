import { Heart, MapPin, Star } from 'lucide-react';
import { motion, useReducedMotion } from 'framer-motion';

import { categoryLabel, hasPrice, placeLabel, price } from '../data/places';
import Cover from './Cover';

export default function PlaceCard({
  place,
  isFavorite,
  onToggleFavorite,
  mode,
  index = 0
}) {
  const reduceMotion = useReducedMotion();
  const rated = place.n > 0 && place.rating > 0;
  const where = [placeLabel(place.area), placeLabel(place.city)]
    .filter(Boolean)
    .join(', ');

  return (
    <article className="place">
      <div className="pic">
        <Cover place={place} eager={index < 3} />

        <span className="tag">{categoryLabel(place.cat)}</span>

        <motion.button
          type="button"
          className="fav"
          aria-pressed={isFavorite}
          aria-label={`${isFavorite ? 'Bỏ lưu' : 'Lưu'} ${place.name}`}
          onClick={() => onToggleFavorite(place)}
          whileTap={reduceMotion ? undefined : { scale: 0.86 }}
        >
          <Heart size={19} aria-hidden="true" />
        </motion.button>
      </div>

      <div className="body">
        <h3>
          <a className="stretch" href={`#place-${place.id}`}>
            {place.name}
          </a>
        </h3>

        <p className="where">
          <MapPin size={14} aria-hidden="true" />
          <span>{where}</span>
        </p>

        <div className="row">
          {rated ? (
            <span className="rating">
              <Star size={14} fill="currentColor" aria-hidden="true" />
              <b>{place.rating.toFixed(1)}</b>
              <span className="muted">({place.n.toLocaleString('vi-VN')})</span>
            </span>
          ) : (
            <span className="muted">Chưa có đánh giá</span>
          )}

          {place.distanceKm != null ? (
            <span className="distance">
              {place.distanceLabel || 'Cách bạn'} {Number(place.distanceKm).toFixed(1)} km
            </span>
          ) : (
            !place.hidePrice &&
            hasPrice(place) && <span className="price">{price(place)}</span>
          )}
        </div>

        {place.note && <p className="note">{place.note}</p>}

        {mode === 'fav' && (
          <button
            type="button"
            className="btn ghost sm remove"
            onClick={() => onToggleFavorite(place)}
          >
            Bỏ khỏi yêu thích
          </button>
        )}
      </div>
    </article>
  );
}
