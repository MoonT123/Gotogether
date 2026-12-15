<<<<<<< HEAD
import { CATS } from '../utils/illustrations';
import { PRICE_OPTIONS } from '../data/places';
import { useMetadata } from '../hooks/useMetadata';
=======
import { PRICE_OPTIONS } from '../data/places';

import { useCategories, useCities } from '../hooks/useCatalogue';
>>>>>>> 7f1c4ffe817425cdbbb00106327b4d01ec2ba0b2

export default function FilterSidebar({
  filters,
  setFilters,
<<<<<<< HEAD
  onClear,
  cities: citiesProp,
  categories: categoriesProp
}) {
  const metadata = useMetadata();
  const cities = citiesProp || metadata.cities.map((c) => c.name);
  const categories = categoriesProp || (
    metadata.categories.length
      ? metadata.categories.map((c) => c.name)
      : CATS
  );
=======
  onClear
}) {
  const cities = useCities();
  const { categories } = useCategories();
>>>>>>> 7f1c4ffe817425cdbbb00106327b4d01ec2ba0b2

  const toggle = (cat) => {
    setFilters((current) => ({
      ...current,
<<<<<<< HEAD
      page: 1,
=======
>>>>>>> 7f1c4ffe817425cdbbb00106327b4d01ec2ba0b2
      cats: current.cats.includes(cat)
        ? current.cats.filter((item) => item !== cat)
        : [...current.cats, cat]
    }));
  };

  return (
    <aside
      className="card filters"
      aria-label="Filters"
    >

      <label>
        Location

        <select
          value={filters.city}
          onChange={(e) =>
            setFilters((current) => ({
              ...current,
<<<<<<< HEAD
              page: 1,
=======
>>>>>>> 7f1c4ffe817425cdbbb00106327b4d01ec2ba0b2
              city: e.target.value
            }))
          }
        >
          <option value="">All locations</option>

          {cities.map((city) => (
<<<<<<< HEAD
            <option key={city} value={city}>
=======
            <option key={city}>
>>>>>>> 7f1c4ffe817425cdbbb00106327b4d01ec2ba0b2
              {city}
            </option>
          ))}
        </select>
      </label>

      <div>
        <h3>Category</h3>

        <div className="chips">
<<<<<<< HEAD
          {categories.map((cat) => (
=======
          {categories.map(({ name: cat }) => (
>>>>>>> 7f1c4ffe817425cdbbb00106327b4d01ec2ba0b2
            <button
              type="button"
              className="chip"
              key={cat}
              aria-pressed={filters.cats.includes(cat)}
              onClick={() => toggle(cat)}
            >
              {cat}
            </button>
          ))}
        </div>
      </div>

      <label>
        Price per person

        <select
          value={filters.price}
          onChange={(e) =>
            setFilters((current) => ({
              ...current,
<<<<<<< HEAD
              page: 1,
=======
>>>>>>> 7f1c4ffe817425cdbbb00106327b4d01ec2ba0b2
              price: e.target.value
            }))
          }
        >
          {PRICE_OPTIONS.map((option) => (
            <option
              key={option.value}
              value={option.value}
            >
              {option.label}
            </option>
          ))}
        </select>
      </label>

      <label>
        Rating

        <select
          value={filters.rating}
          onChange={(e) =>
            setFilters((current) => ({
              ...current,
<<<<<<< HEAD
              page: 1,
=======
>>>>>>> 7f1c4ffe817425cdbbb00106327b4d01ec2ba0b2
              rating: Number(e.target.value)
            }))
          }
        >
          {[
            [0, 'Any rating'],
            [4, '4.0 and up'],
            [4.5, '4.5 and up'],
            [4.8, '4.8 and up']
          ].map(([value, label]) => (
            <option
              key={value}
              value={value}
            >
              {label}
            </option>
          ))}
        </select>
      </label>

      <button
        className="btn ghost sm"
        type="button"
        onClick={onClear}
      >
        Clear filters
      </button>

    </aside>
  );
}
