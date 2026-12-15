import { useCallback, useEffect, useState } from 'react';

import {
  price,
  stars
} from '../data/places';

import {
  art,
  mapSvg
} from '../utils/illustrations';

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

    if (!comment.trim()) {
      setError('Write a few words before posting.');
      return;
    }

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
      </div>

      <div className="detail">

        <div className="col">

          <section className="card panel">
            <h2>About this place</h2>
            <p>{place.desc || `${place.cat} in ${[place.area, place.city].filter(Boolean).join(', ')}.`}</p>
          </section>

          <Gallery place={place} />

          <section className="card panel">

            <h2>Reviews and comments</h2>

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
            )}

          </section>

        </div>

        <div className="col">

          <section className="card panel">

            <dl>

              <div>
                <dt>Address</dt>
                <dd>{place.addr || [place.area, place.city].filter(Boolean).join(', ')}</dd>
              </div>

              <div>
                <dt>Opening hours</dt>
                <dd>{place.hours || 'Not available'}</dd>
              </div>

              <div>
                <dt>Price range</dt>
                <dd>
                  {place.min != null && place.max != null
                    ? `${price(place)} per person`
                    : price(place)}
                </dd>
              </div>

            </dl>

            <button
              className="btn"
              onClick={() =>
                onToggleFavorite(place.id, place)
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
              href={directionsUrl}
            >
              Get Directions ↗
            </a>

          </section>

          <section className="card panel map">

            <h3>Location</h3>

            <Illustration html={mapSvg(place)} />

            <p className="muted">
              {hasCoords
                ? `Pin: ${Number(place.lat).toFixed(5)}, ${Number(place.lng).toFixed(5)} (${[place.area, place.city].filter(Boolean).join(', ')})`
                : `Directions lead to ${[place.area, place.city].filter(Boolean).join(', ')}.`}
            </p>

          </section>

        </div>
      </div>
    </div>
  );
}
