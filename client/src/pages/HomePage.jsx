import { useEffect, useMemo, useRef, useState } from 'react';
import { LocateFixed } from 'lucide-react';
import { motion, useReducedMotion } from 'framer-motion';

import { usePlaces } from '../hooks/usePlaces';
import { useCategories } from '../hooks/useCatalogue';
import { getRecommendations } from '../services/api';
import { toUiPlace } from '../services/placeAdapter';
import { categoryLabel } from '../data/places';
import { PREFERENCE_OPTIONS, VENUE_OPTIONS } from '../data/recommendOptions';
import { CAT_META, metaFor } from '../utils/categories';

import SearchBar from '../components/SearchBar';
import PlaceGrid from '../components/PlaceGrid';
import LovedPlaces from '../components/LovedPlaces';
import PlanPreview from '../components/PlanPreview';

const EVENING = ['17:30', '19:30', '21:00'];

const DISHES = ['Phở', 'Lẩu', 'Hải sản', 'Bún', 'Cơm', 'Nướng', 'Sân vườn', 'Rooftop'];
const AREAS = ['Thủ Đức', 'Dĩ An', 'Vũng Tàu', 'Thủ Dầu Một'];

export default function HomePage({
  favorites,
  isFavorite,
  onToggleFavorite,
  onSearch
}) {
  const reduceMotion = useReducedMotion();
  const { categories } = useCategories();

  const [coordinates, setCoordinates] = useState({ lat: 10.7765, lng: 106.7009 });
  const [located, setLocated] = useState(false);
  const [venue, setVenue] = useState('');
  const [preferences, setPreferences] = useState([]);
  const [recommendations, setRecommendations] = useState([]);
  const [recommendationMeta, setRecommendationMeta] = useState(null);
  const [recommendationLoading, setRecommendationLoading] = useState(true);
  const [recommendationError, setRecommendationError] = useState('');

  // Số thứ tự của lần tìm gần nhất: kết quả về trễ của lần cũ bị bỏ qua.
  const latest = useRef(0);

  const { places: featured, loading: featuredLoading, error: featuredError } =
    usePlaces({ sort: 'popular', minRating: 4.5, limit: 8 });

  const totalPlaces = categories.reduce((sum, c) => sum + (c.placeCount || 0), 0);

  // Biggest categories first; hide the ones with only a handful of places.
  const ranked = [...categories].sort((a, b) => (b.placeCount || 0) - (a.placeCount || 0));
  const rich = ranked.filter((c) => c.placeCount === null || c.placeCount >= 10);
  const shownCategories = rich.length >= 2 ? rich : ranked;

  // Buổi tối mẫu ở đầu trang chỉ dùng địa điểm trong database; chưa tải xong thì chưa hiện.
  const sample = useMemo(() => {
    // Best rated real places: a café, then dinner, then one more stop.
    const cafe = featured.find((p) => p.cat === 'Coffee Shops');
    const dinner = featured.find((p) => p.cat === 'Restaurants');
    if (cafe && dinner) {
      const last =
        featured.find((p) => p.cat === 'Coffee Shops' && p.id !== cafe.id) ||
        featured.find((p) => p.id !== cafe.id && p.id !== dinner.id);
      if (last) {
        return {
          title: 'Một buổi tối cho hai người',
          stops: [cafe, dinner, last].map((place, i) => ({ time: EVENING[i], place }))
        };
      }
    }
    return {
      title: 'Một buổi tối cho hai người',
      stops: featured.slice(0, 3).map((place, i) => ({ time: EVENING[i], place }))
    };
  }, [featured]);

  function togglePreference(value) {
    setPreferences((current) =>
      current.includes(value)
        ? current.filter((item) => item !== value)
        : [...current, value]
    );
  }

  function useMyLocation() {
    if (!navigator.geolocation) {
      setRecommendationError('Thiết bị không hỗ trợ định vị.');
      return;
    }

    setRecommendationLoading(true);
    setRecommendationError('');
    navigator.geolocation.getCurrentPosition(
      ({ coords }) => {
        setCoordinates({ lat: coords.latitude, lng: coords.longitude });
        setLocated(true);
      },
      () => {
        setRecommendationLoading(false);
        setRecommendationError('Không thể truy cập vị trí. Bạn vẫn có thể dùng vị trí TP. HCM mặc định.');
      },
      { enableHighAccuracy: true, timeout: 8000, maximumAge: 300000 }
    );
  }

  async function findRecommendations() {
    const id = ++latest.current;
    setRecommendationLoading(true);
    setRecommendationError('');

    try {
      const json = await getRecommendations({
        lat: coordinates.lat,
        lng: coordinates.lng,
        radiusKm: 5,
        k: 6,
        preferences,
        venue: venue || undefined
      });
      if (id !== latest.current) return; // đã có lần tìm mới hơn
      const distanceLabel = located ? 'Cách bạn' : 'Cách trung tâm';
      setRecommendations((json.data || []).map((p) => ({ ...toUiPlace(p), distanceLabel })));
      setRecommendationMeta(json.meta);
    } catch (error) {
      if (id !== latest.current) return;
      // Báo lỗi thật, không thay bằng địa điểm mẫu: người xem sẽ tưởng là gợi ý của mô hình.
      setRecommendations([]);
      setRecommendationMeta(null);
      setRecommendationError(error.message || 'Không thể tải gợi ý lúc này.');
    } finally {
      if (id === latest.current) setRecommendationLoading(false);
    }
  }

  // Gợi ý ngay khi mở trang và khi vừa có vị trí; đổi bộ lọc thì bấm "Tìm gợi ý".
  useEffect(() => {
    findRecommendations();
    return () => { latest.current += 1; };
  }, [coordinates]);

  // Không dùng href="#goi-y": app coi hash là tên trang nên sẽ tải lại trang chủ.
  function scrollToPlanner() {
    document.getElementById('goi-y')?.scrollIntoView({ behavior: reduceMotion ? 'auto' : 'smooth' });
  }

  const rise = (delay) =>
    reduceMotion
      ? {}
      : {
          initial: { opacity: 0, y: 16 },
          animate: { opacity: 1, y: 0 },
          transition: { duration: 0.6, delay, ease: [0.22, 1, 0.36, 1] }
        };

  return (
    <>
      <section className="hero">
        <div className="wrap hero-grid">
          <div className="hero-copy">
            <motion.h1 {...rise(0)}>Tối nay hai đứa đi đâu?</motion.h1>

            <motion.p className="lede" {...rise(0.08)}>
              {totalPlaces > 0
                ? `${totalPlaces.toLocaleString('vi-VN')} quán cà phê, nhà hàng và điểm vui chơi`
                : 'Quán cà phê, nhà hàng và điểm vui chơi'}{' '}
              quanh TP. Hồ Chí Minh, lọc theo gu của cả hai và chấm điểm bởi
              những người đã đến.
            </motion.p>

            <motion.div {...rise(0.16)}>
              <SearchBar onSearch={onSearch} />
              <p className="hero-hint">
                Chưa biết chọn gì?{' '}
                <button type="button" className="link" onClick={scrollToPlanner}>
                  Để GoTogether gợi ý giúp
                </button>
              </p>
            </motion.div>
          </div>

          <motion.div className="hero-visual" {...rise(0.28)}>
            <PlanPreview title={sample.title} stops={sample.stops} />
          </motion.div>
        </div>
      </section>

      <div className="wrap">
        <section className="block" aria-labelledby="cats-title">
          <div className="head">
            <div>
              <h2 id="cats-title">Hôm nay hai bạn muốn làm gì?</h2>
              <p className="muted">Chọn một kiểu buổi hẹn để xem địa điểm.</p>
            </div>
          </div>

          <div className="cats" data-count={shownCategories.length}>
            {shownCategories.map(({ name: cat, placeCount }) => {
              const meta = metaFor(cat);
              const Icon = meta.icon;
              return (
                <button
                  type="button"
                  className="cat"
                  key={cat}
                  onClick={() => onSearch({ cat })}
                  style={{
                    '--field': meta.field,
                    '--shape': meta.shape,
                    '--dots': meta.dots
                  }}
                >
                  <span className="cat-dots" aria-hidden="true" />
                  <Icon className="cat-icon" strokeWidth={1.3} aria-hidden="true" />
                  <span className="cat-text">
                    <b>{categoryLabel(cat)}</b>
                    <small>
                      {placeCount
                        ? `${placeCount.toLocaleString('vi-VN')} địa điểm`
                        : CAT_META[cat]?.hint}
                    </small>
                  </span>
                </button>
              );
            })}
          </div>

          <div className="quick">
            <span>Tìm nhanh theo món</span>
            <div className="choices">
              {DISHES.map((q) => (
                <button type="button" className="chip" key={q} onClick={() => onSearch({ q })}>
                  {q}
                </button>
              ))}
            </div>
          </div>

          <div className="quick">
            <span>Hoặc theo khu vực</span>
            <div className="choices">
              {AREAS.map((q) => (
                <button type="button" className="chip" key={q} onClick={() => onSearch({ q })}>
                  {q}
                </button>
              ))}
            </div>
          </div>
        </section>

        <section className="block" aria-labelledby="featured-title">
          <div className="head">
            <div>
              <h2 id="featured-title">Được chấm điểm cao</h2>
              <p className="muted">Những nơi từ 4,5 sao trở lên, nhiều lượt đánh giá nhất.</p>
            </div>
            <a className="link" href="#explore">Xem tất cả địa điểm</a>
          </div>

          {featured.length ? (
            <PlaceGrid
              places={featured.slice(0, 4)}
              favorites={favorites}
              isFavorite={isFavorite}
              onToggleFavorite={onToggleFavorite}
            />
          ) : (
            <p className="muted">
              {featuredLoading
                ? 'Đang tải địa điểm…'
                : featuredError
                  ? `Không thể tải địa điểm: ${featuredError}.`
                  : 'Chưa có địa điểm nào.'}
            </p>
          )}
        </section>

        <section className="block planner" id="goi-y" aria-labelledby="planner-title">
          <div className="planner-copy">
            <h2 id="planner-title">Để GoTogether chọn giúp</h2>
            <p className="muted">
              Cho biết hai bạn thích kiểu nào. Mô hình gợi ý sẽ tìm nơi phù hợp
              trong bán kính 5 km quanh vị trí của bạn, mặc định là trung tâm TP. Hồ Chí Minh.
            </p>

            <button type="button" className="btn ghost locate" onClick={useMyLocation}>
              <LocateFixed size={18} aria-hidden="true" />
              {located ? 'Vị trí của bạn' : 'Dùng vị trí của tôi'}
            </button>
          </div>

          <div className="planner-form">
            <fieldset>
              <legend>Loại địa điểm</legend>
              <div className="choices">
                {VENUE_OPTIONS.map(({ value, label }) => (
                  <button
                    type="button"
                    key={value || 'all'}
                    className="chip"
                    aria-pressed={venue === value}
                    onClick={() => setVenue(value)}
                  >
                    {label}
                  </button>
                ))}
              </div>
            </fieldset>

            <fieldset>
              <legend>Sở thích</legend>
              <div className="choices">
                {PREFERENCE_OPTIONS.map(({ value, label }) => (
                  <button
                    type="button"
                    key={value}
                    className="chip"
                    aria-pressed={preferences.includes(value)}
                    onClick={() => togglePreference(value)}
                  >
                    {label}
                  </button>
                ))}
              </div>
            </fieldset>

            <button
              type="button"
              className="btn"
              onClick={findRecommendations}
              disabled={recommendationLoading}
            >
              {recommendationLoading ? 'Đang tìm…' : 'Tìm gợi ý'}
            </button>
          </div>

          {recommendationError && (
            <div className="notice" role="alert">{recommendationError}</div>
          )}

          {!recommendationLoading && !recommendationError && !recommendations.length && (
            <p className="muted results-empty">Không có địa điểm phù hợp trong vòng 5 km. Hãy thử bỏ bớt lựa chọn.</p>
          )}

          {recommendations.length > 0 && (
            <div className="planner-results">
              <p className="muted results-meta">
                {recommendations.length} địa điểm phù hợp
                {' · '}
                {recommendationMeta?.source === 'ml'
                  ? 'đề xuất bởi mô hình ML'
                  : 'gợi ý dự phòng gần đó'}
              </p>
              <PlaceGrid
                places={recommendations}
                favorites={favorites}
                isFavorite={isFavorite}
                onToggleFavorite={onToggleFavorite}
              />
            </div>
          )}
        </section>

        <LovedPlaces
          favorites={favorites}
          isFavorite={isFavorite}
          onToggleFavorite={onToggleFavorite}
        />
      </div>
    </>
  );
}
