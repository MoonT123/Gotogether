import { useCallback, useState } from 'react';
import {
  ArrowUpRight,
  ChevronLeft,
  Clock,
  Heart,
  MapPin,
  Star,
  Wallet
} from 'lucide-react';

import { categoryLabel, hasPrice, placeLabel, price } from '../data/places';

import Cover from '../components/Cover';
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
  const onSummary = useCallback((fresh) => setSummary(fresh), []);

  const place = summary
    ? { ...loadedPlace, rating: summary.rating, n: summary.reviewCount }
    : loadedPlace;

  const rated = place.n > 0 && place.rating > 0;
  const hoursKnown = /\d/.test(place.hours);
  const where = [placeLabel(place.area), placeLabel(place.city)]
    .filter(Boolean)
    .join(', ');

  // Imported places only carry their category as a description, so say more from real fields.
  const about =
    place.desc && place.desc.trim().length > 40
      ? place.desc
      : [
          `${place.desc || categoryLabel(place.cat)} ở ${where || 'TP. Hồ Chí Minh'}.`,
          hoursKnown ? `Mở cửa ${place.hours} hằng ngày.` : '',
          rated
            ? `Điểm trung bình ${place.rating.toFixed(1).replace('.', ',')} trên ${place.n.toLocaleString('vi-VN')} lượt đánh giá.`
            : 'Chưa có lượt đánh giá nào.'
        ]
          .filter(Boolean)
          .join(' ');

  const directionsTarget =
    place.lat != null && place.lng != null
      ? `${place.lat},${place.lng}`
      : `${place.addr}, Vietnam`;

  return (
    <div className="wrap page">
      <a className="link back" href="#explore">
        <ChevronLeft size={18} aria-hidden="true" />
        Quay lại khám phá
      </a>

      <Cover place={place} className="cv-hero" eager />

      <header className="detail-head">
        <div>
          <span className="tag solid">{categoryLabel(place.cat)}</span>
          <h1>{place.name}</h1>

          <p className="detail-meta">
            {rated ? (
              <span className="rating">
                <Star size={16} fill="currentColor" aria-hidden="true" />
                <b>{place.rating.toFixed(1)}</b>
                <span className="muted">
                  ({place.n.toLocaleString('vi-VN')} lượt đánh giá)
                </span>
              </span>
            ) : (
              <span className="muted">Chưa có đánh giá</span>
            )}

            {where && (
              <span className="where">
                <MapPin size={15} aria-hidden="true" />
                {where}
              </span>
            )}
          </p>
        </div>

        <div className="detail-actions">
          <button
            type="button"
            className={isFavorite ? 'btn saved' : 'btn'}
            aria-pressed={isFavorite}
            onClick={() => onToggleFavorite(place)}
          >
            <Heart size={18} fill={isFavorite ? 'currentColor' : 'none'} aria-hidden="true" />
            {isFavorite ? 'Đã lưu' : 'Lưu địa điểm'}
          </button>

          <a
            className="btn ghost"
            target="_blank"
            rel="noopener noreferrer"
            href={`https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(
              directionsTarget
            )}`}
          >
            Mở Google Maps
            <ArrowUpRight size={17} aria-hidden="true" />
          </a>
        </div>
      </header>

      <div className="detail">
        <div className="col">
          <section className="card panel">
            <h2>Về địa điểm này</h2>
            <p className="prose">{about}</p>
          </section>

          <PlaceReviews
            place={place}
            user={user}
            notify={notify}
            onSummary={onSummary}
          />
        </div>

        <div className="col">
          <section className="card panel">
            <h3>Thông tin</h3>

            <dl>
              <div>
                <dt><MapPin size={16} aria-hidden="true" />Địa chỉ</dt>
                <dd>{place.addr}</dd>
              </div>

              <div>
                <dt><Clock size={16} aria-hidden="true" />Giờ mở cửa</dt>
                <dd>{hoursKnown ? `${place.hours}, hằng ngày` : place.hours}</dd>
              </div>

              <div>
                <dt><Wallet size={16} aria-hidden="true" />Khoảng giá</dt>
                <dd>{hasPrice(place) ? `${price(place)} mỗi người` : 'Chưa cập nhật'}</dd>
              </div>
            </dl>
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
