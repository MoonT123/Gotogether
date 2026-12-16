import { useEffect, useState } from 'react';

import { ChevronLeft, ChevronRight, SearchX } from 'lucide-react';

import FilterSidebar from '../components/FilterSidebar';
import PlaceGrid from '../components/PlaceGrid';

import { usePlaces } from '../hooks/usePlaces';

const PAGE_SIZE = 24;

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

  return (
    <div className="wrap page">

      <div className="page-head">
        <h1>Khám phá địa điểm hẹn hò</h1>

        <p className="muted">
          Tìm kiếm và lọc để chọn nơi cả hai cùng yêu thích.
        </p>
      </div>

      <label className="field search-field">
        <span>Tìm kiếm</span>

        <input
          type="search"
          placeholder="Tìm theo tên, khu vực hoặc thành phố"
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

          <div className="results-bar">

            <b>
              {meta
                ? `${total.toLocaleString()} địa điểm`
                : 'Đang tải…'}
            </b>

            <select
              aria-label="Sắp xếp theo"
              value={filters.sort}
              onChange={(e) =>
                setFilters((current) => ({
                  ...current,
                  sort: e.target.value
                }))
              }
            >
              <option value="popular">
                Độ phổ biến
              </option>

              <option value="rating">
                Điểm đánh giá
              </option>
            </select>

          </div>

          {error ? (
            <div className="card empty">
              <h3>Không thể tải địa điểm</h3>

              <p className="muted">
                {error}. Hãy kiểm tra máy chủ rồi thử lại.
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
                <nav className="pager" aria-label="Phân trang">
                  <button
                    type="button"
                    className="btn ghost sm"
                    disabled={page <= 1 || loading}
                    onClick={() => goToPage(page - 1)}
                  >
                    <ChevronLeft size={16} aria-hidden="true" />
                    Trang trước
                  </button>

                  <span className="muted">
                    Trang {page}/{totalPages}
                  </span>

                  <button
                    type="button"
                    className="btn ghost sm"
                    disabled={page >= totalPages || loading}
                    onClick={() => goToPage(page + 1)}
                  >
                    Trang sau
                    <ChevronRight size={16} aria-hidden="true" />
                  </button>
                </nav>
              )}
            </>
          ) : loading ? (
            <p className="muted">Đang tải địa điểm…</p>
          ) : (
            <div className="card empty">

              <SearchX size={34} strokeWidth={1.5} aria-hidden="true" />

              <h3>Chưa tìm thấy địa điểm phù hợp</h3>

              <p className="muted">
                Hãy thử từ khóa khác hoặc xóa bớt bộ lọc.
              </p>

            </div>
          )}

        </div>
      </div>
    </div>
  );
}