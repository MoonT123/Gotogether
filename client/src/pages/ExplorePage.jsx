import { useEffect, useState } from 'react';

import { emptyArt } from '../utils/illustrations';

import Illustration from '../components/Illustration';
import FilterSidebar from '../components/FilterSidebar';
import PlaceGrid from '../components/PlaceGrid';

import { usePlaces } from '../hooks/usePlaces';

const PAGE_SIZE = 24;

const defaults = {
  q: '',
  city: '',
  cats: [],
  price: '',
  rating: 0,
  sort: 'popular'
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
    cats: initialFilters.cats || []
  });

  // Wait until the user stops typing before asking the server.
  const [query, setQuery] = useState(filters.q.trim());

  useEffect(() => {
    const timer = setTimeout(() => setQuery(filters.q.trim()), 300);
    return () => clearTimeout(timer);
  }, [filters.q]);

  const filterKey = JSON.stringify([
    query,
    filters.city,
    filters.cats,
    filters.price,
    filters.rating,
    filters.sort
  ]);

  // The page number belongs to one set of filters; changing a filter goes back to page 1.
  const [pager, setPager] = useState({ key: '', page: 1 });
  const page = pager.key === filterKey ? pager.page : 1;
  const goToPage = (next) => {
    setPager({ key: filterKey, page: next });
    window.scrollTo(0, 0);
  };

  const { places, meta, loading, error } = usePlaces({
    q: query,
    city: filters.city,
    category: filters.cats.join(','),
    price: filters.price,
    minRating: filters.rating || '',
    sort: filters.sort,
    page,
    limit: PAGE_SIZE
  });

  const total = meta?.total ?? 0;
  const totalPages = meta?.totalPages ?? 1;

  return (
    <div className="wrap page">

      <div>
        <h1>Explore date spots</h1>

        <p className="muted">
          Search and filter to find a place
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
              q: e.target.value
            }))
          }
        />
      </label>

      <div className="explore">

        <FilterSidebar
          filters={filters}
          setFilters={setFilters}
          onClear={() => setFilters(defaults)}
        />

        <div className="results">

          <div className="row">

            <b>
              {meta
                ? `${total.toLocaleString()} ${total === 1 ? 'place' : 'places'}`
                : 'Loading…'}
            </b>

            <select
              aria-label="Sort by"
              value={filters.sort}
              onChange={(e) =>
                setFilters((current) => ({
                  ...current,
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
            </select>

          </div>

          {error ? (
            <div className="card empty">
              <h3>Cannot load places</h3>

              <p className="muted">
                {error}. Make sure the backend is running
                (npm run dev) and try again.
              </p>
            </div>
          ) : places.length ? (
            <>
              <PlaceGrid
                places={places}
                favorites={favorites}
                isFavorite={isFavorite}
                onToggleFavorite={onToggleFavorite}
              />

              {totalPages > 1 && (
                <div className="row" style={{ justifyContent: 'center', gap: 12, marginTop: 20 }}>
                  <button
                    type="button"
                    className="btn ghost sm"
                    disabled={page <= 1 || loading}
                    onClick={() => goToPage(page - 1)}
                  >
                    ← Previous
                  </button>

                  <span className="muted">
                    Page {page} of {totalPages}
                  </span>

                  <button
                    type="button"
                    className="btn ghost sm"
                    disabled={page >= totalPages || loading}
                    onClick={() => goToPage(page + 1)}
                  >
                    Next →
                  </button>
                </div>
              )}
            </>
          ) : loading ? (
            <p className="muted">Loading places…</p>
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
