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
      .catch((err) => { if (!cancelled) setLoadError(err.message || 'Không thể tải đánh giá.'); })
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
      setError('Hãy viết vài dòng trước khi đăng.');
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
      notify(editingId ? 'Đã cập nhật đánh giá' : 'Đã đăng đánh giá');
      resetForm();
    } catch (err) {
      setError(err.status === 401 ? 'Vui lòng đăng nhập lại để gửi đánh giá.' : err.message || 'Không thể lưu đánh giá.');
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
    if (!window.confirm('Bạn có chắc muốn xóa đánh giá này không?')) return;
    writes.current += 1;
    try {
      const { data } = await deleteReview(review.id);
      setReviews((current) => current.filter((item) => item.id !== review.id));
      onSummary(data.place);
      if (editingId === review.id) resetForm();
      notify('Đã xóa đánh giá');
    } catch (err) {
      notify(err.message || 'Không thể xóa đánh giá.');
    } finally {
      writes.current += 1;
    }
  }

  const showForm = !loading && !loadError && (editingId !== null || canReview(user, reviews));

  return (
    <section className="card panel">

      <h2>Đánh giá và nhận xét</h2>

      {!user && (
        <p className="muted">
          <a className="link" href="#login">Đăng nhập</a> để gửi đánh giá hoặc nhận xét.
        </p>
      )}

      {showForm && (
        <form className="col" onSubmit={submit} style={{ gap: 10 }}>

          <label>
            Đánh giá của bạn

            <select value={rating} onChange={(e) => setRating(Number(e.target.value))}>
              {[5, 4, 3, 2, 1].map((number) => (
                <option key={number} value={number}>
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
              onChange={(e) => setComment(e.target.value)}
            />
          </label>

          <div className="err" role="alert">{error}</div>

          <div>
            <button className="btn sm" disabled={saving}>
              {saving ? 'Đang lưu…' : editingId ? 'Cập nhật đánh giá' : 'Đăng đánh giá'}
            </button>

            {editingId !== null && (
              <>
                {' '}
                <button type="button" className="btn ghost sm" onClick={resetForm}>
                  Hủy
                </button>
              </>
            )}
          </div>

        </form>
      )}

      {loading && <p className="muted">Đang tải đánh giá…</p>}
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
                        Chỉnh sửa
                      </button>
                      {' '}
                    </>
                  )}
                  <button type="button" className="btn ghost sm" onClick={() => remove(review)}>
                    Xóa
                  </button>
                </div>
              )}
            </div>

          </div>
        );
      })}

      {!loading && !loadError && !reviews.length && (
        <p className="muted">
          Chưa có đánh giá GoTogether nào.
          {place.sourceId && place.n > 0
            ? ' Điểm đánh giá phía trên được lấy từ Google Maps.'
            : ' Hãy là người đầu tiên chia sẻ trải nghiệm!'}
        </p>
      )}

    </section>
  );
}
