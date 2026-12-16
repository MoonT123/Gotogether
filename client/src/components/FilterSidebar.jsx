import { PRICE_OPTIONS } from '../data/places';

import { useCategories, useCities } from '../hooks/useCatalogue';
import { categoryLabel, placeLabel } from '../data/places';

export default function FilterSidebar({
  filters,
  setFilters,
  onClear
}) {
  const cities = useCities();
  const { categories } = useCategories();

  const toggle = (cat) => {
    setFilters((current) => ({
      ...current,
      cats: current.cats.includes(cat)
        ? current.cats.filter((item) => item !== cat)
        : [...current.cats, cat]
    }));
  };

  return (
    <aside
      className="card filters"
      aria-label="Bộ lọc"
    >

      <label>
        Khu vực

        <select
          value={filters.city}
          onChange={(e) =>
            setFilters((current) => ({
              ...current,
              city: e.target.value
            }))
          }
        >
          <option value="">Tất cả khu vực</option>

          {cities.map((city) => (
            <option key={city} value={city}>
              {placeLabel(city)}
            </option>
          ))}
        </select>
      </label>

      <div>
        <h3>Danh mục</h3>

        <div className="chips">
          {categories.map(({ name: cat }) => (
            <button
              type="button"
              className="chip"
              key={cat}
              aria-pressed={filters.cats.includes(cat)}
              onClick={() => toggle(cat)}
            >
              {categoryLabel(cat)}
            </button>
          ))}
        </div>
      </div>

      <label>
        Giá mỗi người

        <select
          value={filters.price}
          onChange={(e) =>
            setFilters((current) => ({
              ...current,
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
        Đánh giá

        <select
          value={filters.rating}
          onChange={(e) =>
            setFilters((current) => ({
              ...current,
              rating: Number(e.target.value)
            }))
          }
        >
          {[
            [0, 'Mọi mức đánh giá'],
            [4, 'Từ 4,0 sao'],
            [4.5, 'Từ 4,5 sao'],
            [4.8, 'Từ 4,8 sao']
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
        Xóa bộ lọc
      </button>

    </aside>
  );
}