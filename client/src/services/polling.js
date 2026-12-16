export const POLL_MS = 10_000;

/**
 * Gọi `refresh` mỗi 10 giây khi tab đang được xem, và ngay khi người dùng quay lại tab.
 * Trả về hàm dừng, dùng làm hàm dọn dẹp của useEffect.
 */
export function startPolling(refresh, { ms = POLL_MS, doc = document } = {}) {
  const run = () => {
    if (doc.visibilityState === 'visible') refresh();
  };
  const timer = setInterval(run, ms);
  doc.addEventListener('visibilitychange', run);
  return () => {
    clearInterval(timer);
    doc.removeEventListener('visibilitychange', run);
  };
}
