import { useEffect } from 'react';

export default function Toast({
  message,
  onClose
}) {
  useEffect(() => {
    if (!message) return;

    const timer = setTimeout(onClose, 2600);

    return () => clearTimeout(timer);
  }, [message, onClose]);

  return message ? (
    <div id="toast" role="status">
      {message}
    </div>
  ) : null;
}
