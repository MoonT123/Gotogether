<<<<<<< HEAD
import { useCallback, useEffect, useState } from 'react';

import {
=======
import { useState } from 'react';

import {
  SAMPLE_REVIEWS,
>>>>>>> 7f1c4ffe817425cdbbb00106327b4d01ec2ba0b2
  price,
  stars
} from '../data/places';

import {
  art,
  mapSvg
} from '../utils/illustrations';

<<<<<<< HEAD
import {
  getReviews,
  postReview,
  updateReview,
  deleteReview
} from '../services/api';
import { fetchPlaceById } from '../services/placesService';

import Illustration from '../components/Illustration';
import { Gallery } from '../components/Gallery';

export default function DetailPage({
  placeId,
  isFavorite,
  onToggleFavorite,
  user,
  notify
}) {
  const [place, setPlace] = useState(null);
  const [reviewsList, setReviewsList] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');

  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState('');
  const [editingId, setEditingId] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const loadData = useCallback(async () => {
    setLoading(true);
    setLoadError('');
    try {
      const [placeData, reviewsRes] = await Promise.all([
        fetchPlaceById(placeId),
        getReviews(placeId, { page: 1, limit: 50 })
      ]);
      setPlace(placeData);
      setReviewsList(reviewsRes.data || []);
    } catch (err) {
      setLoadError(err.message || 'Unable to load place details.');
    } finally {
      setLoading(false);
    }
  }, [placeId]);

  useEffect(() => {
    setEditingId(null);
    setComment('');
    setRating(5);
    setError('');
    loadData();
  }, [loadData]);

  const myReview = user
    ? reviewsList.find((r) => r.author?.id === user.id)
    : null;

  async function submit(e) {
    e.preventDefault();

    if (!user) {
      window.location.hash = 'login';
      return;
    }

=======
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

  // Built-in demo places come with two sample reviews. Real catalogue places do not get invented ones.
  const sampleReviews = place.sourceId ? [] : SAMPLE_REVIEWS;
  const reviewCount = place.n + mine.length;
  const hoursKnown = /\d/.test(place.hours);

  const directionsTarget =
    place.lat != null && place.lng != null
      ? `${place.lat},${place.lng}`
      : `${place.area}, ${place.city}, Vietnam`;

  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState('');
  const [error, setError] = useState('');

  function submit(e) {
    e.preventDefault();

>>>>>>> 7f1c4ffe817425cdbbb00106327b4d01ec2ba0b2
    if (!comment.trim()) {
      setError('Write a few words before posting.');
      return;
    }

<<<<<<< HEAD
    setSubmitting(true);
    setError('');
    try {
      const res = editingId
        ? await updateReview(editingId, rating, comment.trim())
        : await postReview(place.id, rating, comment.trim());

      const { review, place: summary } = res.data;

      setReviewsList((current) =>
        editingId
          ? current.map((item) => (item.id === review.id ? review : item))
          : [review, ...current]
      );

      if (summary) {
        setPlace((current) =>
          current
            ? {
                ...current,
                rating: Number(summary.rating ?? current.rating),
                n: summary.reviewCount ?? current.n
              }
            : current
        );
      }

      setEditingId(null);
      setComment('');
      setRating(5);
      notify(editingId ? 'Review updated' : 'Review posted');
    } catch (err) {
      setError(err.message || 'Unable to save review.');
    } finally {
      setSubmitting(false);
    }
  }

  function startEdit(review) {
    setEditingId(review.id);
    setRating(review.rating);
    setComment(review.comment);
    setError('');
  }

  async function handleDelete(reviewId) {
    try {
      const res = await deleteReview(reviewId);
      setReviewsList((current) => current.filter((item) => item.id !== reviewId));
      if (res?.data?.place) {
        setPlace((current) =>
          current
            ? {
                ...current,
                rating: Number(res.data.place.rating ?? 0),
                n: res.data.place.reviewCount ?? 0
              }
            : current
        );
      }
      if (editingId === reviewId) {
        setEditingId(null);
        setComment('');
        setRating(5);
      }
      notify('Review deleted');
    } catch (err) {
      notify(err.message || 'Unable to delete review');
    }
  }

  if (loading) {
    return (
      <div className="wrap page">
        <a className="link" href="#explore">
          ← Back to Explore
        </a>
        <div className="card empty">
          <p className="muted">Loading place details…</p>
        </div>
      </div>
    );
  }

  if (loadError || !place) {
    return (
      <div className="wrap page">
        <a className="link" href="#explore">
          ← Back to Explore
        </a>
        <div className="card empty">
          <h2>Place not found</h2>
          <p className="err">{loadError || 'This place could not be found.'}</p>
          <a className="btn sm" href="#explore">
            Browse places
          </a>
        </div>
      </div>
    );
  }

  const hasReviews = place.n > 0 && place.rating > 0;
  const hasCoords = place.lat != null && place.lng != null;
  const directionsUrl = hasCoords
    ? `https://www.google.com/maps/dir/?api=1&destination=${place.lat},${place.lng}`
    : `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(
        place.addr || [place.area, place.city, 'Vietnam'].filter(Boolean).join(', ')
      )}`;

  const showForm = user && (!myReview || editingId !== null);

=======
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

>>>>>>> 7f1c4ffe817425cdbbb00106327b4d01ec2ba0b2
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

<<<<<<< HEAD
        {hasReviews ? (
          <p>
            <span className="stars">
              {stars(place.rating)}
            </span>

            {' '}

            <b>{place.rating.toFixed(1)}</b>

            {' '}

            <span className="muted">
              ({place.n.toLocaleString()} reviews)
            </span>
          </p>
        ) : (
          <p className="muted">No ratings yet</p>
        )}
=======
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
              ? `(${reviewCount} reviews)`
              : 'No reviews yet'}
          </span>
        </p>
>>>>>>> 7f1c4ffe817425cdbbb00106327b4d01ec2ba0b2
      </div>

      <div className="detail">

        <div className="col">

          <section className="card panel">
            <h2>About this place</h2>
<<<<<<< HEAD
            <p>{place.desc || `${place.cat} in ${[place.area, place.city].filter(Boolean).join(', ')}.`}</p>
=======
            <p>{place.desc || 'No description yet.'}</p>
>>>>>>> 7f1c4ffe817425cdbbb00106327b4d01ec2ba0b2
          </section>

          <Gallery place={place} />

          <section className="card panel">

            <h2>Reviews and comments</h2>

<<<<<<< HEAD
            {showForm ? (
              <form
                className="col"
                onSubmit={submit}
                style={{ gap: 10 }}
              >
                <label>
                  {editingId ? 'Edit your rating' : 'Your rating'}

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
                  {editingId ? 'Edit your comment' : 'Your comment'}

                  <textarea
                    rows="3"
                    maxLength="1000"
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

                <div className="actions">
                  <button className="btn sm" disabled={submitting}>
                    {submitting
                      ? 'Saving…'
                      : editingId
                      ? 'Update review'
                      : 'Post review'}
                  </button>

                  {editingId && (
                    <button
                      type="button"
                      className="btn ghost sm"
                      onClick={() => {
                        setEditingId(null);
                        setComment('');
                        setRating(5);
                        setError('');
                      }}
                    >
                      Cancel
                    </button>
                  )}
                </div>
              </form>
            ) : !user ? (
              <p className="muted">
                <a className="link" href="#login">
                  Log in
                </a>{' '}
                to leave a rating or comment.
              </p>
            ) : null}

            {reviewsList.length ? (
              reviewsList.map((review) => {
                const authorName = review.author?.name || 'User';
                const canEdit = user && review.author?.id === user.id;
                const canDelete = user && (canEdit || user.role === 'admin');

                return (
                  <div
                    className="review"
                    key={review.id}
                  >
                    <span className="avatar">
                      {review.author?.avatarUrl ? (
                        <img src={review.author.avatarUrl} alt="" />
                      ) : (
                        authorName[0]?.toUpperCase()
                      )}
                    </span>

                    <div style={{ flex: 1 }}>
                      <div className="row">
                        <span>
                          <b>{authorName}</b>

                          {' '}

                          <span className="stars">
                            {stars(review.rating)}
                          </span>
                        </span>

                        {review.createdAt && (
                          <small className="muted">
                            {new Date(review.createdAt).toLocaleDateString()}
                          </small>
                        )}
                      </div>

                      <p>{review.comment}</p>

                      {(canEdit || canDelete) && (
                        <div className="actions" style={{ paddingTop: 6 }}>
                          {canEdit && (
                            <button
                              type="button"
                              className="btn ghost sm"
                              style={{ flex: 'none' }}
                              onClick={() => startEdit(review)}
                            >
                              Edit
                            </button>
                          )}

                          {canDelete && (
                            <button
                              type="button"
                              className="btn ghost sm"
                              style={{ flex: 'none' }}
                              onClick={() => handleDelete(review.id)}
                            >
                              Delete
                            </button>
                          )}
                        </div>
                      )}
                    </div>
                  </div>
                );
              })
            ) : (
              <p className="muted">
                No GoTogether reviews yet.
                {place.n > 0
                  ? ` The ${place.rating.toFixed(1)}★ rating above comes from ${place.n.toLocaleString()} Google Maps reviews.`
                  : ' Be the first to share your experience!'}
              </p>
=======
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
>>>>>>> 7f1c4ffe817425cdbbb00106327b4d01ec2ba0b2
            )}

          </section>

        </div>

        <div className="col">

          <section className="card panel">

            <dl>

              <div>
                <dt>Address</dt>
<<<<<<< HEAD
                <dd>{place.addr || [place.area, place.city].filter(Boolean).join(', ')}</dd>
=======
                <dd>{place.addr}</dd>
>>>>>>> 7f1c4ffe817425cdbbb00106327b4d01ec2ba0b2
              </div>

              <div>
                <dt>Opening hours</dt>
<<<<<<< HEAD
                <dd>{place.hours || 'Not available'}</dd>
=======
                <dd>
                  {hoursKnown ? `${place.hours}, daily` : place.hours}
                </dd>
>>>>>>> 7f1c4ffe817425cdbbb00106327b4d01ec2ba0b2
              </div>

              <div>
                <dt>Price range</dt>
                <dd>
<<<<<<< HEAD
                  {place.min != null && place.max != null
                    ? `${price(place)} per person`
                    : price(place)}
=======
                  {place.max
                    ? `${price(place)} per person`
                    : 'Not listed'}
>>>>>>> 7f1c4ffe817425cdbbb00106327b4d01ec2ba0b2
                </dd>
              </div>

            </dl>

            <button
              className="btn"
              onClick={() =>
<<<<<<< HEAD
                onToggleFavorite(place.id, place)
=======
                onToggleFavorite(place.id)
>>>>>>> 7f1c4ffe817425cdbbb00106327b4d01ec2ba0b2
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
<<<<<<< HEAD
              href={directionsUrl}
=======
              href={`https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(
                directionsTarget
              )}`}
>>>>>>> 7f1c4ffe817425cdbbb00106327b4d01ec2ba0b2
            >
              Get Directions ↗
            </a>

          </section>

          <section className="card panel map">

            <h3>Location</h3>

            <Illustration html={mapSvg(place)} />

            <p className="muted">
<<<<<<< HEAD
              {hasCoords
                ? `Pin: ${Number(place.lat).toFixed(5)}, ${Number(place.lng).toFixed(5)} (${[place.area, place.city].filter(Boolean).join(', ')})`
                : `Directions lead to ${[place.area, place.city].filter(Boolean).join(', ')}.`}
=======
              {place.lat != null && place.lng != null
                ? 'Illustrated map. Get Directions opens the exact location in Google Maps.'
                : `Illustrated map. This place has no pin, so directions lead to ${place.area}.`}
>>>>>>> 7f1c4ffe817425cdbbb00106327b4d01ec2ba0b2
            </p>

          </section>

        </div>
      </div>
    </div>
  );
}
