import { art } from '../utils/illustrations';
import { price, stars } from '../data/places';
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
<<<<<<< HEAD
          delay: Math.min(index * 0.04, 0.32),
=======
          delay: Math.min(index * 0.07, 0.35),
>>>>>>> 7f1c4ffe817425cdbbb00106327b4d01ec2ba0b2
          ease: [0.22, 1, 0.36, 1]
        }
      };

<<<<<<< HEAD
  const hasReviews = place.n > 0 && place.rating > 0;

=======
>>>>>>> 7f1c4ffe817425cdbbb00106327b4d01ec2ba0b2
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
            isFavorite ? 'Remove' : 'Add'
          } ${place.name} to favorites`}
<<<<<<< HEAD
          onClick={() => onToggleFavorite(place.id, place)}
=======
          onClick={() => onToggleFavorite(place.id)}
>>>>>>> 7f1c4ffe817425cdbbb00106327b4d01ec2ba0b2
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
          {place.cat}
        </span>

        <h3>
          <a href={`#place-${place.id}`}>
            {place.name}
          </a>
        </h3>

        <span className="muted">
<<<<<<< HEAD
          📍 {[place.area, place.city].filter(Boolean).join(', ')}
        </span>

        <div className="row">
          {hasReviews ? (
=======
          📍 {place.area}, {place.city}
        </span>

        <div className="row">
          {place.n > 0 && place.rating > 0 ? (
>>>>>>> 7f1c4ffe817425cdbbb00106327b4d01ec2ba0b2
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
<<<<<<< HEAD
                ({place.n.toLocaleString()})
              </span>
            </span>
          ) : (
            <span className="muted">No ratings yet</span>
=======
                ({place.n})
              </span>
            </span>
          ) : (
            <span className="muted">
              No ratings yet
            </span>
>>>>>>> 7f1c4ffe817425cdbbb00106327b4d01ec2ba0b2
          )}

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
<<<<<<< HEAD
              onClick={() => onToggleFavorite(place.id, place)}
=======
              onClick={() => onToggleFavorite(place.id)}
>>>>>>> 7f1c4ffe817425cdbbb00106327b4d01ec2ba0b2
            >
              Remove from Favorites
            </button>
          )}

        </div>
      </div>
    </motion.article>
  );
}
