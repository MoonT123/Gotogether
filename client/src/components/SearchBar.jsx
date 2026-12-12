
import { CATS } from '../utils/illustrations';
import { CITIES } from '../data/places';

export default function SearchBar({
  initial = {},
  onSearch
}) {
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
          placeholder="e.g. Honey Window"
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

          {CITIES.map((city) => (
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

          {CATS.map((cat) => (
            <option key={cat}>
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
