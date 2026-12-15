<<<<<<< HEAD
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
=======
import { useCategories, useCities } from '../hooks/useCatalogue';

export default function SearchBar({
  initial = {},
  onSearch
}) {
  const cities = useCities();
  const { categories } = useCategories();
>>>>>>> 7f1c4ffe817425cdbbb00106327b4d01ec2ba0b2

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
<<<<<<< HEAD
        Place name or area

        <input
          name="q"
          placeholder="e.g. Rooftop, Bến Thành, Hải sản"
=======
        Place name

        <input
          name="q"
          placeholder="e.g. phở, cà phê"
>>>>>>> 7f1c4ffe817425cdbbb00106327b4d01ec2ba0b2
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

      <label>
        Category

        <select
          name="cat"
          defaultValue={initial.cat || ''}
        >
          <option value="">All categories</option>

<<<<<<< HEAD
          {categories.map((cat) => (
            <option key={cat} value={cat}>
              {cat}
=======
          {categories.map(({ name }) => (
            <option key={name}>
              {name}
>>>>>>> 7f1c4ffe817425cdbbb00106327b4d01ec2ba0b2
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
