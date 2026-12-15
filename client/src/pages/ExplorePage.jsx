import { useEffect, useMemo, useState } from 'react';

import { CATS, emptyArt } from '../utils/illustrations';

import Illustration from '../components/Illustration';
import FilterSidebar from '../components/FilterSidebar';
import PlaceGrid from '../components/PlaceGrid';

import { useMetadata } from '../hooks/useMetadata';
import { usePlaces } from '../hooks/usePlaces';

const PAGE_LIMIT = 24;

const defaults = {
  q: '',
  city: '',
  cats: [],
  price: '',
  rating: 0,
  sort: 'popular',
  page: 1
};

export default function ExplorePage({
  initialFilters = {},
  favorites,
  isFavorite,
  onToggleFavorite
}) {
  const [filters, setFilters] = useState({
    ...defaults,
    ...initialFilters,
    cats: initialFilters.cats || [],
    page: initialFilters.page || 1
  });

  const [debouncedQ, setDebouncedQ] = useState(filters.q);

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedQ(filters.q);
    }, 250);
    return () => clearTimeout(timer);
  }, [filters.q]);

  const { categories, cities } = useMetadata();
  const cityNames = useMemo(() => cities.map((c) => c.name), [cities]);
  const categoryNames = useMemo(
    () => (categories.length ? categories.map((c) => c.name) : CATS),
    [categories]
  );

  const queryParams = useMemo(() => ({
    q: debouncedQ.trim() || undefined,
    city: filters.city || undefined,
    category: filters.cats.length ? filters.cats.join(',') : undefined,
    price: filters.price || undefined,
    minRating: filters.rating > 0 ? filters.rating : undefined,
    sort: filters.sort,
    page: filters.page,
    limit: PAGE_LIMIT
  }), [debouncedQ, filters.city, filters.cats, filters.price, filters.rating, filters.sort, filters.page]);

  const { places, meta, loading, error, reload } = usePlaces(queryParams);

  const changePage = (nextPage) => {
    setFilters((current) => ({
      ...current,
      page: nextPage
    }));
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <div className="wrap page">

      <div>
        <h1>Explore date spots</h1>

        <p className="muted">
          Search and filter across real places to find a spot
          you will both love.
        </p>
      </div>

      <label>
        Search

        <input
          type="search"
          placeholder="Search by name, area or city"
          value={filters.q}
          onChange={(e) =>
            setFilters((current) => ({
              ...current,
              page: 1,
              q: e.target.value
            }))
          }
        />
      </label>

      <div className="explore">

        <FilterSidebar
          filters={filters}
          setFilters={setFilters}
          cities={cityNames}
          categories={categoryNames}
          onClear={() => setFilters(defaults)}
        />

        <div className="results">

          <div className="row">

            <b>
              {loading && !places.length
                ? 'Loading places…'
                : `${(meta?.total ?? places.length).toLocaleString()} ${
                    (meta?.total ?? places.length) === 1 ? 'place' : 'places'
                  }`}
            </b>

            <select
              aria-label="Sort by"
              value={filters.sort}
              onChange={(e) =>
                setFilters((current) => ({
                  ...current,
                  page: 1,
                  sort: e.target.value
                }))
              }
            >
              <option value="popular">
                Sort by popularity
              </option>

              <option value="rating">
                Sort by rating
              </option>

              <option value="newest">
                Sort by newest
              </option>
            </select>

          </div>

          {error ? (
            <div className="card empty">
              <h3>Could not load places</h3>
              <p className="err">{error}</p>
              <button className="btn sm" onClick={reload}>
                Try again
              </button>
            </div>
          ) : loading && !places.length ? (
            <div className="card empty">
              <p className="muted">Loading places from catalogue…</p>
            </div>
          ) : places.length ? (
            <>
              <div className={loading ? 'results-dimmed' : undefined}>
                <PlaceGrid
                  places={places}
                  favorites={favorites}
                  isFavorite={isFavorite}
                  onToggleFavorite={onToggleFavorite}
                />
              </div>

              {meta && meta.totalPages > 1 && (
                <div className="pagination" role="navigation" aria-label="Pagination">
                  <button
                    type="button"
                    className="btn ghost sm"
                    disabled={meta.page <= 1 || loading}
                    onClick={() => changePage(meta.page - 1)}
                  >
                    ← Previous
                  </button>

                  <span className="muted">
                    Page <b>{meta.page}</b> of <b>{meta.totalPages}</b>
                  </span>

                  <button
                    type="button"
                    className="btn ghost sm"
                    disabled={meta.page >= meta.totalPages || loading}
                    onClick={() => changePage(meta.page + 1)}
                  >
                    Next →
                  </button>
                </div>
              )}
            </>
          ) : (
            <div className="card empty">

              <Illustration html={emptyArt} />

              <h3>No places match yet</h3>

              <p className="muted">
                Try a different name or clear some filters.
              </p>

            </div>
          )}

        </div>
      </div>
    </div>
  );
}
