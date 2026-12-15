<<<<<<< HEAD
import { useEffect, useMemo, useState } from 'react';

import { CATS, emptyArt } from '../utils/illustrations';
=======
import { useEffect, useState } from 'react';

import { emptyArt } from '../utils/illustrations';
>>>>>>> 7f1c4ffe817425cdbbb00106327b4d01ec2ba0b2

import Illustration from '../components/Illustration';
import FilterSidebar from '../components/FilterSidebar';
import PlaceGrid from '../components/PlaceGrid';

<<<<<<< HEAD
import { useMetadata } from '../hooks/useMetadata';
import { usePlaces } from '../hooks/usePlaces';

const PAGE_LIMIT = 24;
=======
import { usePlaces } from '../hooks/usePlaces';

const PAGE_SIZE = 24;
>>>>>>> 7f1c4ffe817425cdbbb00106327b4d01ec2ba0b2

const defaults = {
  q: '',
  city: '',
  cats: [],
  price: '',
  rating: 0,
<<<<<<< HEAD
  sort: 'popular',
  page: 1
=======
  sort: 'popular'
>>>>>>> 7f1c4ffe817425cdbbb00106327b4d01ec2ba0b2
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
<<<<<<< HEAD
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

=======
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

>>>>>>> 7f1c4ffe817425cdbbb00106327b4d01ec2ba0b2
  return (
    <div className="wrap page">

      <div>
        <h1>Explore date spots</h1>

        <p className="muted">
<<<<<<< HEAD
          Search and filter across real places to find a spot
=======
          Search and filter to find a place
>>>>>>> 7f1c4ffe817425cdbbb00106327b4d01ec2ba0b2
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
<<<<<<< HEAD
              page: 1,
=======
>>>>>>> 7f1c4ffe817425cdbbb00106327b4d01ec2ba0b2
              q: e.target.value
            }))
          }
        />
      </label>

      <div className="explore">

        <FilterSidebar
          filters={filters}
          setFilters={setFilters}
<<<<<<< HEAD
          cities={cityNames}
          categories={categoryNames}
=======
>>>>>>> 7f1c4ffe817425cdbbb00106327b4d01ec2ba0b2
          onClear={() => setFilters(defaults)}
        />

        <div className="results">

          <div className="row">

            <b>
<<<<<<< HEAD
              {loading && !places.length
                ? 'Loading places…'
                : `${(meta?.total ?? places.length).toLocaleString()} ${
                    (meta?.total ?? places.length) === 1 ? 'place' : 'places'
                  }`}
=======
              {meta
                ? `${total.toLocaleString()} ${total === 1 ? 'place' : 'places'}`
                : 'Loading…'}
>>>>>>> 7f1c4ffe817425cdbbb00106327b4d01ec2ba0b2
            </b>

            <select
              aria-label="Sort by"
              value={filters.sort}
              onChange={(e) =>
                setFilters((current) => ({
                  ...current,
<<<<<<< HEAD
                  page: 1,
=======
>>>>>>> 7f1c4ffe817425cdbbb00106327b4d01ec2ba0b2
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
<<<<<<< HEAD

              <option value="newest">
                Sort by newest
              </option>
=======
>>>>>>> 7f1c4ffe817425cdbbb00106327b4d01ec2ba0b2
            </select>

          </div>

          {error ? (
            <div className="card empty">
<<<<<<< HEAD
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
=======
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
>>>>>>> 7f1c4ffe817425cdbbb00106327b4d01ec2ba0b2
                  >
                    ← Previous
                  </button>

                  <span className="muted">
<<<<<<< HEAD
                    Page <b>{meta.page}</b> of <b>{meta.totalPages}</b>
=======
                    Page {page} of {totalPages}
>>>>>>> 7f1c4ffe817425cdbbb00106327b4d01ec2ba0b2
                  </span>

                  <button
                    type="button"
                    className="btn ghost sm"
<<<<<<< HEAD
                    disabled={meta.page >= meta.totalPages || loading}
                    onClick={() => changePage(meta.page + 1)}
=======
                    disabled={page >= totalPages || loading}
                    onClick={() => goToPage(page + 1)}
>>>>>>> 7f1c4ffe817425cdbbb00106327b4d01ec2ba0b2
                  >
                    Next →
                  </button>
                </div>
              )}
            </>
<<<<<<< HEAD
=======
          ) : loading ? (
            <p className="muted">Loading places…</p>
>>>>>>> 7f1c4ffe817425cdbbb00106327b4d01ec2ba0b2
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
