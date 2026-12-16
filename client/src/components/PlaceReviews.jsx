import { useEffect, useRef, useState } from 'react';

import { deleteReview, getPlace, getReviews, postReview, updateReview } from '../services/api';
import { canReview } from '../services/reviewRules';
import { startPolling } from '../services/polling';
import { stars } from '../data/places';

/**
 * Review của một quán, lưu trong database. Khách chỉ đọc được.
 * onSummary nhận điểm mới { rating, reviewCount } để trang cập nhật số sao ngay.
 */
export default function PlaceReviews({ place, user, notify, onSummary }) {
  const [reviews, setReviews] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');

  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState('');
  const [editingId, setEditingId] = useState(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  // Tăng mỗi lần mình đăng, sửa hoặc xoá: kết quả tự cập nhật bắt đầu trước đó đã cũ, phải bỏ.
  const writes = useRef(0);

  // Tự cập nhật để thấy review của người khác mà không cần tải lại trang.
  useEffect(() => startPolling(async () => {
    const before = writes.current;
    try {
      const [list, fresh] = await Promise.all([
        getReviews(place.id, { page: 1, limit: 50 }),
        getPlace(place.id)
      ]);
      if (before !== writes.current) return;
      setReviews(list.data);
      setLoadError('');
      onSummary(fresh.data);
    } catch {
      // mất mạng một lúc: giữ danh sách đang có, lần sau thử lại
    }
  }), [place.id, onSummary]);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setLoadError('');
    getReviews(place.id, { page: 1, limit: 50 })
      .then((json) => { if (!cancelled) setReviews(json.data); })
      .catch((err) => { if (!cancelled) setLoadError(err.message || 'Unable to load reviews.'); })
      .finally(() => { if (!cancelled) setLoading(false); });
    return () => { cancelled = true; };
  }, [place.id]);

  function resetForm() {
    setEditingId(null);
    setComment('');
    setRating(5);
    setError('');
  }

  async function submit(e) {
    e.preventDefault();

    if (!comment.trim()) {
      setError('Write a few words before posting.');
      return;
    }

    setSaving(true);
    setError('');
    writes.current += 1;
    try {
      const { data } = editingId
        ? await updateReview(editingId, rating, comment.trim())
        : await postReview(place.id, rating, comment.trim());

      setReviews((current) =>
        editingId
          ? current.map((item) => (item.id === data.review.id ? data.review : item))
          : [data.review, ...current]
      );
      onSummary(data.place);
      notify(editingId ? 'Review updated' : 'Review posted');
      resetForm();
    } catch (err) {
      setError(err.status === 401 ? 'Please log in again to post your review.' : err.message || 'Unable to save review.');
    } finally {
      writes.current += 1;
      setSaving(false);
    }
  }

  function startEdit(review) {
    setEditingId(review.id);
    setRating(review.rating);
    setComment(review.comment);
    setError('');
  }

  async function remove(review) {
    if (!window.confirm('Delete this review?')) return;
    writes.current += 1;
    try {
      const { data } = await deleteReview(review.id);
      setReviews((current) => current.filter((item) => item.id !== review.id));
      onSummary(data.place);
      if (editingId === review.id) resetForm();
      notify('Review deleted');
    } catch (err) {
      notify(err.message || 'Unable to delete review');
    } finally {
      writes.current += 1;
    }
  }

  const showForm = !loading && !loadError && (editingId !== null || canReview(user, reviews));

  return (
    <section className="card panel">

      <h2>Reviews and comments</h2>

      {!user && (
        <p className="muted">
          <a className="link" href="#login">Log in</a> to leave a rating or comment.
        </p>
      )}

      {showForm && (
        <form className="col" onSubmit={submit} style={{ gap: 10 }}>

          <label>
            Your rating

            <select value={rating} onChange={(e) => setRating(Number(e.target.value))}>
              {[5, 4, 3, 2, 1].map((number) => (
                <option key={number} value={number}>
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
              onChange={(e) => setComment(e.target.value)}
            />
          </label>

          <div className="err" role="alert">{error}</div>

          <div>
            <button className="btn sm" disabled={saving}>
              {saving ? 'Saving…' : editingId ? 'Update review' : 'Post review'}
            </button>

            {editingId !== null && (
              <>
                {' '}
                <button type="button" className="btn ghost sm" onClick={resetForm}>
                  Cancel
                </button>
              </>
            )}
          </div>

        </form>
      )}

      {loading && <p className="muted">Loading reviews…</p>}
      {loadError && <p className="err">{loadError}</p>}

      {reviews.map((review) => {
        const isMine = user?.id === review.author.id;

        return (
          <div className="review" key={review.id}>

            <span className="avatar">
              {review.author.avatarUrl ? (
                <img src={review.author.avatarUrl} alt="" />
              ) : (
                review.author.name[0]?.toUpperCase()
              )}
            </span>

            <div>
              <b>{review.author.name}</b>
              {' '}
              <span className="stars">{stars(review.rating)}</span>
              {' '}
              <small className="muted">{new Date(review.createdAt).toLocaleDateString()}</small>

              <p>{review.comment}</p>

              {(isMine || user?.role === 'admin') && (
                <div>
                  {isMine && (
                    <>
                      <button type="button" className="btn ghost sm" onClick={() => startEdit(review)}>
                        Edit
                      </button>
                      {' '}
                    </>
                  )}
                  <button type="button" className="btn ghost sm" onClick={() => remove(review)}>
                    Delete
                  </button>
                </div>
              )}
            </div>

          </div>
        );
      })}

      {!loading && !loadError && !reviews.length && (
        <p className="muted">
          No GoTogether reviews yet.
          {place.sourceId && place.n > 0
            ? ' The rating above comes from Google Maps.'
            : ' Be the first to share your experience!'}
        </p>
      )}

    </section>
  );
}
