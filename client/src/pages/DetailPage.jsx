import { useState } from 'react';

import {
  categoryLabel,
  price,
  stars
} from '../data/places';

import { art } from '../utils/illustrations';

import Illustration from '../components/Illustration';
import {Gallery} from '../components/Gallery';
import PlaceMap from '../components/PlaceMap';
import PlaceReviews from '../components/PlaceReviews';
import SimilarPlaces from '../components/SimilarPlaces';

export default function DetailPage({
  place: loadedPlace,
  isFavorite,
  isPlaceFavorite,
  onToggleFavorite,
  user,
  notify
}) {
  // Điểm mới do server trả về sau khi đăng, sửa hoặc xoá review.
  const [summary, setSummary] = useState(null);
  const place = summary
    ? { ...loadedPlace, rating: summary.rating, n: summary.reviewCount }
    : loadedPlace;

  const hoursKnown = /\d/.test(place.hours);

  const directionsTarget =
    place.lat != null && place.lng != null
      ? `${place.lat},${place.lng}`
      : `${place.addr}, Vietnam`;

  return (
    <div className="wrap page">

      <a className="link" href="#explore">
        ← Quay lại khám phá
      </a>

      <div className="cover">
        <Illustration html={art(place, 0, 1)} />
      </div>

      <div>
        <span className="tag">
          {categoryLabel(place.cat)}
        </span>

        <h1>{place.name}</h1>

        <p>
          {place.rating > 0 ? (
            <>
              <span className="stars">
                {stars(place.rating)}
              </span>

              {' '}

              <b>{place.rating.toFixed(1)}</b>

              {' '}
            </>
          ) : null}

          <span className="muted">
            {place.n > 0
              ? `(${place.n} lượt đánh giá)`
              : 'Chưa có đánh giá'}
          </span>
        </p>
      </div>

      <div className="detail">

        <div className="col">

          <section className="card panel">
            <h2>Về địa điểm này</h2>
            <p>{place.desc || 'Chưa có mô tả.'}</p>
          </section>

          <Gallery place={place} />

          <PlaceReviews
            place={place}
            user={user}
            notify={notify}
            onSummary={setSummary}
          />

        </div>

        <div className="col">

          <section className="card panel">

            <dl>

              <div>
                <dt>Địa chỉ</dt>
                <dd>{place.addr}</dd>
              </div>

              <div>
                <dt>Giờ mở cửa</dt>
                <dd>
                  {hoursKnown ? `${place.hours}, hằng ngày` : place.hours}
                </dd>
              </div>

              <div>
                <dt>Khoảng giá</dt>
                <dd>
                  {place.max || place.min
                    ? `${price(place)} mỗi người`
                    : 'Chưa cập nhật'}
                </dd>
              </div>

            </dl>

            <button
              className="btn"
              onClick={() =>
                onToggleFavorite(place)
              }
            >
              {isFavorite
                ? '♥ Đã lưu yêu thích'
                : '♡ Lưu vào yêu thích'}
            </button>

            <a
              className="btn ghost"
              target="_blank"
              rel="noopener noreferrer"
              href={`https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(
                directionsTarget
              )}`}
            >
              Mở bằng Google Maps ↗
            </a>

          </section>

          <PlaceMap place={place} />

        </div>
      </div>

      <SimilarPlaces
        placeId={place.id}
        isFavorite={isPlaceFavorite}
        onToggleFavorite={onToggleFavorite}
      />
    </div>
  );
}