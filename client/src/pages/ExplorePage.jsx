
import { useMemo, useState } from 'react';

import { emptyArt } from '../utils/illustrations';

import Illustration from '../components/Illustration';
import FilterSidebar from '../components/FilterSidebar';
import PlaceGrid from '../components/PlaceGrid';

import { filterPlaces } from '../services/placesService';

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

  const results = useMemo(
    () => filterPlaces(filters),
    [filters]
  );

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
              {results.length}{' '}
              {results.length === 1
                ? 'place'
                : 'places'}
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

          {results.length ? (
            <PlaceGrid
              places={results}
              favorites={favorites}
              isFavorite={isFavorite}
              onToggleFavorite={onToggleFavorite}
            />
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
