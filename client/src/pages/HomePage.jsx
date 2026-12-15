<<<<<<< HEAD
import { useCallback, useEffect, useMemo, useState } from 'react';
import { motion, useReducedMotion } from 'framer-motion';

import {
  CATS,
  ICON,
  scene
} from '../utils/illustrations';

import Illustration from '../components/Illustration';
import SearchBar from '../components/SearchBar';
import PlaceGrid from '../components/PlaceGrid';

import { useMetadata } from '../hooks/useMetadata';
import { fetchFeaturedPlaces } from '../services/placesService';
=======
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
import { motion, useReducedMotion } from 'framer-motion';
>>>>>>> 7f1c4ffe817425cdbbb00106327b4d01ec2ba0b2

export default function HomePage({
  favorites,
  isFavorite,
  onToggleFavorite,
  onSearch
}) {
  const reduceMotion = useReducedMotion();
<<<<<<< HEAD
  const { categories, cities } = useMetadata();

  const [featured, setFeatured] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadFeatured = useCallback(() => {
    setLoading(true);
    setError('');
    fetchFeaturedPlaces(4)
      .then((items) => setFeatured(items))
      .catch((err) => setError(err.message || 'Unable to load featured places.'))
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    loadFeatured();
  }, [loadFeatured]);

  const categoryItems = useMemo(() => {
    const countByName = new Map(
      categories.map((item) => [item.name, item.placeCount])
    );
    const list = CATS.map((name) => ({
      name,
      placeCount: countByName.get(name) ?? 0
    }));
    for (const item of categories) {
      if (!CATS.includes(item.name)) {
        list.push({ name: item.name, placeCount: item.placeCount });
      }
    }
    return list;
  }, [categories]);

  const cityNames = useMemo(() => cities.map((c) => c.name), [cities]);
  const categoryNames = useMemo(
    () => (categories.length ? categories.map((c) => c.name) : CATS),
    [categories]
  );
=======
  const { categories } = useCategories();

  // Popular places with a good rating (the database holds thousands, so show only a few).
  const { places: featured, loading: featuredLoading, error: featuredError } = usePlaces({
    sort: 'popular',
    minRating: 4.5,
    limit: 4
  });
>>>>>>> 7f1c4ffe817425cdbbb00106327b4d01ec2ba0b2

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
<<<<<<< HEAD
            <SearchBar
              cities={cityNames}
              categories={categoryNames}
              onSearch={onSearch}
            />
=======
            <SearchBar onSearch={onSearch} />
>>>>>>> 7f1c4ffe817425cdbbb00106327b4d01ec2ba0b2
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

<<<<<<< HEAD
            {categoryItems.map((cat) => (
              <button
                className="card cat"
                key={cat.name}
                data-category={cat.name}
                onClick={() => onSearch({ cat: cat.name })}
              >
                <Illustration
                  html={`<svg viewBox="0 0 100 100" aria-hidden="true">${ICON[cat.name] || ICON.Restaurants}</svg>`}
                />

                <span>{cat.name}</span>

                <small>
                  {cat.placeCount.toLocaleString()}{' '}
                  {cat.placeCount === 1 ? 'place' : 'places'}
=======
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
>>>>>>> 7f1c4ffe817425cdbbb00106327b4d01ec2ba0b2
                </small>
              </button>
            ))}

          </div>
        </section>

        <section className="block">

          <div className="head">

            <div>
              <h2>Featured Places</h2>

              <p>
<<<<<<< HEAD
                Highly rated spots from our catalogue for your next date.
=======
                Highly rated spots for your next date.
>>>>>>> 7f1c4ffe817425cdbbb00106327b4d01ec2ba0b2
              </p>
            </div>

            <a className="link" href="#explore">
              See all places →
            </a>

          </div>

<<<<<<< HEAD
          {loading ? (
            <div className="card empty">
              <p className="muted">Loading featured places…</p>
            </div>
          ) : error ? (
            <div className="card empty">
              <p className="err">{error}</p>
              <button className="btn sm" onClick={loadFeatured}>
                Try again
              </button>
            </div>
          ) : (
=======
          {featured.length ? (
>>>>>>> 7f1c4ffe817425cdbbb00106327b4d01ec2ba0b2
            <PlaceGrid
              places={featured}
              favorites={favorites}
              isFavorite={isFavorite}
              onToggleFavorite={onToggleFavorite}
            />
<<<<<<< HEAD
=======
          ) : (
            <p className="muted">
              {featuredLoading
                ? 'Loading places…'
                : featuredError
                  ? `Cannot load places: ${featuredError}.`
                  : 'No places yet.'}
            </p>
>>>>>>> 7f1c4ffe817425cdbbb00106327b4d01ec2ba0b2
          )}

        </section>

      </div>
    </>
  );
}
