import { useEffect, useState } from 'react';

import { fetchLoved } from '../services/placeLists';
import { startPolling } from '../services/polling';
import PlaceGrid from './PlaceGrid';

/** Mục trên trang Home, ẩn khi chưa có quán nào đủ review. */
export default function LovedPlaces(gridProps) {
  const [places, setPlaces] = useState([]);

  useEffect(() => {
    let cancelled = false;
    const refresh = () =>
      fetchLoved()
        .then((list) => { if (!cancelled) setPlaces(list); })
        .catch(() => {}); // mất mạng một lúc: giữ danh sách đang có
    refresh();
    const stop = startPolling(refresh);
    return () => { cancelled = true; stop(); };
  }, []);

  if (!places.length) return null;

  return (
    <section className="block">
      <div className="head">
        <div>
          <h2>Loved on GoTogether</h2>
          <p>Top rated by people using this app.</p>
        </div>
      </div>

      <PlaceGrid places={places} {...gridProps} />
    </section>
  );
}
