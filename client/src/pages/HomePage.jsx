import {
  ICON,
  scene,
  art
} from '../utils/illustrations';

import { useState } from 'react';
import { LocateFixed, Sparkles } from 'lucide-react';

import { usePlaces } from '../hooks/usePlaces';
import { useCategories } from '../hooks/useCatalogue';
import { getRecommendations } from '../services/api';
import { toUiPlace } from '../services/placeAdapter';
import { categoryLabel, PLACES } from '../data/places';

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
  const [locationLabel, setLocationLabel] = useState('TP. HCM');
  const [venue, setVenue] = useState('');
  const [preferences, setPreferences] = useState([]);
  const [recommendations, setRecommendations] = useState(() => PLACES.slice(0, 6));
  const [recommendationMeta, setRecommendationMeta] = useState({ source: 'demo' });
  const [recommendationLoading, setRecommendationLoading] = useState(false);
  const [recommendationError, setRecommendationError] = useState('');

  const preferenceOptions = ['chay', 'lẩu', 'cà phê', 'view đẹp', 'yên tĩnh'];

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
        setLocationLabel('Vị trí của bạn');
        setRecommendationLoading(false);
      },
      () => {
        setRecommendationLoading(false);
        setRecommendationError('Không thể truy cập vị trí. Bạn vẫn có thể dùng vị trí TP. HCM mặc định.');
      },
      { enableHighAccuracy: true, timeout: 8000, maximumAge: 300000 }
    );
  }

  async function findRecommendations() {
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
      setRecommendations((json.data || []).map(toUiPlace));
      setRecommendationMeta(json.meta);
    } catch (error) {
      setRecommendations(PLACES.slice(0, 6));
      setRecommendationMeta({ source: 'demo' });
      setRecommendationError(error.message || 'Không thể tải gợi ý lúc này.');
    } finally {
      setRecommendationLoading(false);
    }
  }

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
              {locationLabel}
            </button>
          </div>

          <div className="ml-controls">
            <label>
              Loại địa điểm
              <select value={venue} onChange={(event) => setVenue(event.target.value)}>
                <option value="">Tất cả</option>
                <option value="café">Cà phê</option>
                <option value="restaurant">Nhà hàng</option>
                <option value="park">Công viên</option>
                <option value="museum">Bảo tàng</option>
                <option value="bar">Quán bar</option>
              </select>
            </label>

            <fieldset>
              <legend>Sở thích</legend>
              <div className="ml-preferences">
                {preferenceOptions.map((option) => (
                  <button
                    type="button"
                    key={option}
                    className={preferences.includes(option) ? 'preference active' : 'preference'}
                    aria-pressed={preferences.includes(option)}
                    onClick={() => togglePreference(option)}
                  >
                    {option}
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

          {recommendations.length > 0 && (
            <div className="ml-results">
              <div className="ml-results-meta">
                <span>{recommendations.length} địa điểm phù hợp</span>
                <span>
                  {recommendationMeta?.source === 'ml'
                    ? 'Đề xuất bởi mô hình ML'
                    : recommendationMeta?.source === 'demo'
                      ? 'Dữ liệu địa điểm mẫu'
                      : 'Gợi ý dự phòng gần bạn'}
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