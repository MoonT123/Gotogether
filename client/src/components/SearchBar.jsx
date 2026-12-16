import { useCategories, useCities } from '../hooks/useCatalogue';
import { categoryLabel, placeLabel } from '../data/places';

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
        Tên địa điểm

        <input
          name="q"
          placeholder="Ví dụ: phở, cà phê"
          defaultValue={initial.q || ''}
        />
      </label>

      <label>
        Khu vực

        <select
          name="city"
          defaultValue={initial.city || ''}
        >
          <option value="">Tất cả khu vực</option>

          {cities.map((city) => (
            <option key={city} value={city}>
              {placeLabel(city)}
            </option>
          ))}
        </select>
      </label>

      <label>
        Danh mục

        <select
          name="cat"
          defaultValue={initial.cat || ''}
        >
          <option value="">Tất cả danh mục</option>

          {categories.map(({ name }) => (
            <option key={name} value={name}>
              {categoryLabel(name)}
            </option>
          ))}
        </select>
      </label>

      <button className="btn">
        Tìm kiếm
      </button>

    </form>
  );
}