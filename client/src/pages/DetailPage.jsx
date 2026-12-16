import { useState } from 'react';

import {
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

  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState('');
  const [error, setError] = useState('');

  function submit(e) {
    e.preventDefault();

    if (!comment.trim()) {
      setError('Hãy viết vài dòng trước khi đăng.');
      return;
    }

    setReviews((old) => ({
      ...old,
      [place.id]: [
        [
          user?.name || 'You',
          rating,
          comment.trim()
        ],
        ...(old[place.id] || [])
      ]
    }));

    setComment('');
    setError('');

    notify('Đã đăng đánh giá');
  }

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
          {place.cat}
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
            {reviewCount > 0
              ? `(${reviewCount} lượt đánh giá)`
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

          <section className="card panel">

            <h2>Đánh giá và nhận xét</h2>

            <form
              className="col"
              onSubmit={submit}
              style={{ gap: 10 }}
            >

              <label>
                Đánh giá của bạn

                <select
                  value={rating}
                  onChange={(e) =>
                    setRating(Number(e.target.value))
                  }
                >
                  {[5, 4, 3, 2, 1].map((number) => (
                    <option
                      key={number}
                      value={number}
                    >
                      {'★'.repeat(number)} ({number})
                    </option>
                  ))}
                </select>
              </label>

              <label>
                Nhận xét của bạn

                <textarea
                  rows="3"
                  maxLength="500"
                  placeholder="Buổi hẹn của bạn ở đây thế nào?"
                  value={comment}
                  onChange={(e) =>
                    setComment(e.target.value)
                  }
                />
              </label>

              <div className="err">
                {error}
              </div>

              <div>
                <button className="btn sm">
                  Đăng đánh giá
                </button>
              </div>

            </form>

            {[...mine, ...sampleReviews].map(
              ([name, score, text], index) => (
                <div
                  className="review"
                  key={`${name}-${index}`}
                >
                  <span className="avatar">
                    {name[0]}
                  </span>

                  <div>
                    <b>{name}</b>

                    {' '}

                    <span className="stars">
                      {stars(score)}
                    </span>

                    <p>{text}</p>
                  </div>
                </div>
              )
            )}

          </section>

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
                  {place.max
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