
import { useState } from 'react';

import {
  SAMPLE_REVIEWS,
  price,
  stars
} from '../data/places';

import {
  art,
  mapSvg
} from '../utils/illustrations';

import Illustration from '../components/Illustration';
import {Gallery} from '../components/Gallery';

export default function DetailPage({
  place,
  isFavorite,
  onToggleFavorite,
  reviews,
  setReviews,
  user,
  notify
}) {
  const mine = reviews[place.id] || [];

  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState('');
  const [error, setError] = useState('');

  function submit(e) {
    e.preventDefault();

    if (!user) {
      window.location.hash = 'login';
      return;
    }

    if (!comment.trim()) {
      setError('Write a few words before posting.');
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

    notify('Review posted');
  }

  return (
    <div className="wrap page">

      <a className="link" href="#explore">
        ← Back to Explore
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
          <span className="stars">
            {stars(place.rating)}
          </span>

          {' '}

          <b>{place.rating.toFixed(1)}</b>

          {' '}

          <span className="muted">
            ({place.n + mine.length} reviews)
          </span>
        </p>
      </div>

      <div className="detail">

        <div className="col">

          <section className="card panel">
            <h2>About this place</h2>
            <p>{place.desc}</p>
          </section>

          <Gallery place={place} />

          <section className="card panel">

            <h2>Reviews and comments</h2>

            {user ? (
              <form
                className="col"
                onSubmit={submit}
                style={{ gap: 10 }}
              >
                <label>
                  Your rating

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
                  Your comment

                  <textarea
                    rows="3"
                    maxLength="500"
                    placeholder="How was your date here?"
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
                    Post review
                  </button>
                </div>
              </form>
            ) : (
              <p className="muted">
                <a className="link" href="#login">
                  Log in
                </a>{' '}
                to leave a rating or comment.
              </p>
            )}

            {[...mine, ...SAMPLE_REVIEWS].map(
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
                <dt>Address</dt>
                <dd>{place.addr}</dd>
              </div>

              <div>
                <dt>Opening hours</dt>
                <dd>{place.hours}, daily</dd>
              </div>

              <div>
                <dt>Price range</dt>
                <dd>
                  {price(place)} per person
                </dd>
              </div>

            </dl>

            <button
              className="btn"
              onClick={() =>
                onToggleFavorite(place.id)
              }
            >
              {isFavorite
                ? '♥ Saved to Favorites'
                : '♡ Save to Favorites'}
            </button>

            <a
              className="btn ghost"
              target="_blank"
              rel="noopener noreferrer"
              href={`https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(
                place.area + ', ' + place.city + ', Vietnam'
              )}`}
            >
              Get Directions ↗
            </a>

          </section>

          <section className="card panel map">

            <h3>Location</h3>

            <Illustration html={mapSvg(place)} />

            <p className="muted">
              Illustrated map. This sample place has
              no real pin, so directions lead to
              {` ${place.area}`}.
            </p>

          </section>

        </div>
      </div>
    </div>
  );
}
