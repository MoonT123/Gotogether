import { useCategories, useCities } from '../hooks/useCatalogue';

export default function SearchBar({
  initial = {},
  onSearch
}) {
  const cities = useCities();
  const { categories } = useCategories();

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
        Place name

        <input
          name="q"
          placeholder="e.g. phở, cà phê"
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
            <option key={city}>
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

          {categories.map(({ name }) => (
            <option key={name}>
              {name}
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
