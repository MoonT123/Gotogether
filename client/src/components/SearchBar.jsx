import { Search } from 'lucide-react';

import { useCategories, useCities } from '../hooks/useCatalogue';
import { categoryLabel, placeLabel } from '../data/places';

export default function SearchBar({ initial = {}, onSearch }) {
  const cities = useCities();
  const { categories } = useCategories();

  function submit(e) {
    e.preventDefault();
    const data = new FormData(e.currentTarget);
    onSearch({ q: data.get('q'), city: data.get('city'), cat: data.get('cat') });
  }

  return (
    <form className="search" onSubmit={submit} role="search">
      <label className="field">
        <span>Tên quán hoặc món</span>
        <input
          name="q"
          placeholder="Phở, cà phê, lẩu…"
          defaultValue={initial.q || ''}
          autoComplete="off"
        />
      </label>

      <label className="field">
        <span>Khu vực</span>
        <select name="city" defaultValue={initial.city || ''}>
          <option value="">Tất cả khu vực</option>
          {cities.map((city) => (
            <option key={city} value={city}>
              {placeLabel(city)}
            </option>
          ))}
        </select>
      </label>

      <label className="field">
        <span>Loại địa điểm</span>
        <select name="cat" defaultValue={initial.cat || ''}>
          <option value="">Tất cả</option>
          {categories.map(({ name }) => (
            <option key={name} value={name}>
              {categoryLabel(name)}
            </option>
          ))}
        </select>
      </label>

      <button className="btn search-submit">
        <Search size={19} aria-hidden="true" />
        <span>Tìm địa điểm</span>
      </button>
    </form>
  );
}
