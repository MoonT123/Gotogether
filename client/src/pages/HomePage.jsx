import {
  ICON,
  scene,
  art
} from '../utils/illustrations';

import { useEffect, useRef, useState } from 'react';
import { LocateFixed, Sparkles } from 'lucide-react';

import { usePlaces } from '../hooks/usePlaces';
import { useCategories } from '../hooks/useCatalogue';
import { getRecommendations } from '../services/api';
import { toUiPlace } from '../services/placeAdapter';
import { categoryLabel } from '../data/places';
import { PREFERENCE_OPTIONS, VENUE_OPTIONS } from '../data/recommendOptions';

import Illustration from '../components/Illustration';
import SearchBar from '../components/SearchBar';
import PlaceGrid from '../components/PlaceGrid';
import LovedPlaces from '../components/LovedPlaces';
import { motion, useReducedMotion } from 'framer-motion';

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

  // Popular places with a good rating (the database holds thousands, so show only a few).
  const { places: featured, loading: featuredLoading, error: featuredError } = usePlaces({
    sort: 'popular',
    minRating: 4.5,
    limit: 4
  });

  return (
    <>
      <div className="hero">

        <Illustration
          html={scene()}
          className="scene-holder"
        />

        <div className="wrap">

          <motion.h1
            initial={reduceMotion ? false : { opacity: 0, y: 18 }}
            animate={reduceMotion ? undefined : { opacity: 1, y: 0 }}
            transition={{ duration: 0.68, ease: [0.22, 1, 0.36, 1] }}
          >
            Mỗi buổi hẹn là một chuyến phiêu lưu nhỏ!
          </motion.h1>

          <motion.p
            initial={reduceMotion ? false : { opacity: 0, y: 12 }}
            animate={reduceMotion ? undefined : { opacity: 1, y: 0 }}
            transition={{ duration: 0.58, delay: 0.08, ease: [0.22, 1, 0.36, 1] }}
          >
            Khám phá những địa điểm thú vị và cùng nhau
            tạo nên kỷ niệm khó quên.
          </motion.p>

          <motion.div
            className="hero-search"
            initial={reduceMotion ? false : { opacity: 0, y: 16, scale: 0.985 }}
            animate={reduceMotion ? undefined : { opacity: 1, y: 0, scale: 1 }}
            transition={{ duration: 0.62, delay: 0.16, ease: [0.22, 1, 0.36, 1] }}
          >
            <SearchBar onSearch={onSearch} />
          </motion.div>

        </div>
      </div>

      <div className="wrap">

        <section className="block ml-recommendations" aria-labelledby="ml-recommendations-title">
          <div className="ml-recommendations-head">
            <div>
              <span className="ml-kicker"><Sparkles size={15} aria-hidden="true" /> Gợi ý từ AI</span>
              <h2 id="ml-recommendations-title">CHỌN ĐỊA ĐIỂM CHO CẶP ĐÔI</h2>
              <p>Chọn kiểu địa điểm và sở thích. Mô hình sẽ tìm quán phù hợp gần vị trí của bạn.</p>
            </div>
            <button className="btn ghost location-button" type="button" onClick={useMyLocation}>
              <LocateFixed size={17} aria-hidden="true" />
              {located ? 'Vị trí của bạn' : 'Dùng vị trí của tôi'}
            </button>
          </div>

          <div className="ml-controls">
            <label>
              Loại địa điểm
              <select value={venue} onChange={(event) => setVenue(event.target.value)}>
                {VENUE_OPTIONS.map(({ value, label }) => (
                  <option key={value} value={value}>{label}</option>
                ))}
              </select>
            </label>

            <fieldset>
              <legend>Sở thích</legend>
              <div className="ml-preferences">
                {PREFERENCE_OPTIONS.map(({ value, label }) => (
                  <button
                    type="button"
                    key={value}
                    className={preferences.includes(value) ? 'preference active' : 'preference'}
                    aria-pressed={preferences.includes(value)}
                    onClick={() => togglePreference(value)}
                  >
                    {label}
                  </button>
                ))}
              </div>
            </fieldset>

            <button className="btn ml-submit" type="button" onClick={findRecommendations} disabled={recommendationLoading}>
              <Sparkles size={17} aria-hidden="true" />
              {recommendationLoading ? 'Đang tìm…' : 'Tìm gợi ý'}
            </button>
          </div>

          {recommendationError && <div className="ml-error" role="alert">{recommendationError}</div>}

          {!recommendationLoading && !recommendationError && !recommendations.length && (
            <p className="muted">Không có địa điểm phù hợp trong vòng 5 km. Hãy thử bỏ bớt lựa chọn.</p>
          )}

          {recommendations.length > 0 && (
            <div className="ml-results">
              <div className="ml-results-meta">
                <span>{recommendations.length} địa điểm phù hợp</span>
                <span>
                  {recommendationMeta?.source === 'ml'
                    ? 'Đề xuất bởi mô hình ML'
                    : 'Gợi ý dự phòng gần đó'}
                </span>
              </div>
              <PlaceGrid
                places={recommendations}
                favorites={favorites}
                isFavorite={isFavorite}
                onToggleFavorite={onToggleFavorite}
              />
            </div>
          )}
        </section>

        <section className="block">

          <div className="head">
            <div>
              <h2>
                Hôm nay bạn muốn đi đâu?
              </h2>

              <p>
                Chọn một danh mục để bắt đầu lên kế hoạch.
              </p>
            </div>
          </div>

          <div className="cats">

            {categories.map(({ name: cat, placeCount }) => (
              <button
                className="card cat"
                key={cat}
                data-category={cat}
                onClick={() => onSearch({ cat })}
              >
                <Illustration
                  html={`<svg viewBox="0 0 100 100" aria-hidden="true">${ICON[cat]}</svg>`}
                />

                <span>{categoryLabel(cat)}</span>

                <small>
                  {placeCount === null
                    ? 'Khám phá'
                    : `${placeCount.toLocaleString()} địa điểm`}
                </small>
              </button>
            ))}

          </div>
        </section>

        <LovedPlaces
          favorites={favorites}
          isFavorite={isFavorite}
          onToggleFavorite={onToggleFavorite}
        />

        <section className="block">

          <div className="head">

            <div>
              <h2>Địa điểm nổi bật</h2>

              <p>
                Những địa điểm được đánh giá cao cho buổi hẹn tiếp theo.
              </p>
            </div>

            <a className="link" href="#explore">
              Xem tất cả địa điểm →
            </a>

          </div>

          {featured.length ? (
            <PlaceGrid
              places={featured}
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

      </div>
    </>
  );
}