import { CATS } from '../utils/illustrations';
import { useMetadata } from '../hooks/useMetadata';

export default function SearchBar({
  initial = {},
  cities: citiesProp,
  categories: categoriesProp,
  onSearch
}) {
  const metadata = useMetadata();
  const cities = citiesProp || metadata.cities.map((c) => c.name);
  const categories = categoriesProp || (
    metadata.categories.length
      ? metadata.categories.map((c) => c.name)
      : CATS
  );

  function submit(e) {
    e.preventDefault();

    const data = new FormData(e.currentTarget);

    onSearch({
      q: data.get('q'),
      city: data.get('city'),
      cat: data.get('cat')
    });
  }

  return (
    <form
      className="card search"
      onSubmit={submit}
    >

      <label>
        Place name or area

        <input
          name="q"
          placeholder="e.g. Rooftop, Bến Thành, Hải sản"
          defaultValue={initial.q || ''}
        />
      </label>

      <label>
        Location

        <select
          name="city"
          defaultValue={initial.city || ''}
        >
          <option value="">All locations</option>

          {cities.map((city) => (
            <option key={city} value={city}>
              {city}
            </option>
          ))}
        </select>
      </label>

      <label>
        Category

        <select
          name="cat"
          defaultValue={initial.cat || ''}
        >
          <option value="">All categories</option>

          {categories.map((cat) => (
            <option key={cat} value={cat}>
              {cat}
            </option>
          ))}
        </select>
      </label>

      <button className="btn">
        Search
      </button>

    </form>
  );
}
