import {
  ICON,
  scene,
  art
} from '../utils/illustrations';

import { usePlaces } from '../hooks/usePlaces';
import { useCategories } from '../hooks/useCatalogue';

import Illustration from '../components/Illustration';
import SearchBar from '../components/SearchBar';
import PlaceGrid from '../components/PlaceGrid';
import LovedPlaces from '../components/LovedPlaces';
import { motion, useReducedMotion } from 'framer-motion';

export default function HomePage({
  favorites,
  isFavorite,
  onToggleFavorite,
  onSearch
}) {
  const reduceMotion = useReducedMotion();
  const { categories } = useCategories();

  // Popular places with a good rating (the database holds thousands, so show only a few).
  const { places: featured, loading: featuredLoading, error: featuredError } = usePlaces({
    sort: 'popular',
    minRating: 4.5,
    limit: 4
  });

  return (
    <>
      <div className="hero">

        <Illustration
          html={scene()}
          className="scene-holder"
        />

        <div className="wrap">

          <motion.h1
            initial={reduceMotion ? false : { opacity: 0, y: 18 }}
            animate={reduceMotion ? undefined : { opacity: 1, y: 0 }}
            transition={{ duration: 0.68, ease: [0.22, 1, 0.36, 1] }}
          >
            Make Every Date a Little Adventure!
          </motion.h1>

          <motion.p
            initial={reduceMotion ? false : { opacity: 0, y: 12 }}
            animate={reduceMotion ? undefined : { opacity: 1, y: 0 }}
            transition={{ duration: 0.58, delay: 0.08, ease: [0.22, 1, 0.36, 1] }}
          >
            Discover lovely places and create
            unforgettable memories together.
          </motion.p>

          <motion.div
            className="hero-search"
            initial={reduceMotion ? false : { opacity: 0, y: 16, scale: 0.985 }}
            animate={reduceMotion ? undefined : { opacity: 1, y: 0, scale: 1 }}
            transition={{ duration: 0.62, delay: 0.16, ease: [0.22, 1, 0.36, 1] }}
          >
            <SearchBar onSearch={onSearch} />
          </motion.div>

        </div>
      </div>

      <div className="wrap">

        <section className="block">

          <div className="head">
            <div>
              <h2>
                What are you in the mood for?
              </h2>

              <p>
                Pick a category to start planning.
              </p>
            </div>
          </div>

          <div className="cats">

            {categories.map(({ name: cat, placeCount }) => (
              <button
                className="card cat"
                key={cat}
                data-category={cat}
                onClick={() => onSearch({ cat })}
              >
                <Illustration
                  html={`<svg viewBox="0 0 100 100" aria-hidden="true">${ICON[cat]}</svg>`}
                />

                <span>{cat}</span>

                <small>
                  {placeCount === null
                    ? 'Explore'
                    : `${placeCount.toLocaleString()} places`}
                </small>
              </button>
            ))}

          </div>
        </section>

        <LovedPlaces
          favorites={favorites}
          isFavorite={isFavorite}
          onToggleFavorite={onToggleFavorite}
        />

        <section className="block">

          <div className="head">

            <div>
              <h2>Featured Places</h2>

              <p>
                Highly rated spots for your next date.
              </p>
            </div>

            <a className="link" href="#explore">
              See all places →
            </a>

          </div>

          {featured.length ? (
            <PlaceGrid
              places={featured}
              favorites={favorites}
              isFavorite={isFavorite}
              onToggleFavorite={onToggleFavorite}
            />
          ) : (
            <p className="muted">
              {featuredLoading
                ? 'Loading places…'
                : featuredError
                  ? `Cannot load places: ${featuredError}.`
                  : 'No places yet.'}
            </p>
          )}

        </section>

      </div>
    </>
  );
}