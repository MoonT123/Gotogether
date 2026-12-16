import { useEffect, useState } from 'react';

import { fetchSimilar } from '../services/placeLists';
import PlaceGrid from './PlaceGrid';

/** Quán tương tự trong vòng 10 km, do hệ thống gợi ý (ML) chọn. Ẩn khi không có kết quả. */
export default function SimilarPlaces({ placeId, ...gridProps }) {
  const [places, setPlaces] = useState([]);

  useEffect(() => {
    let cancelled = false;
    setPlaces([]);
    fetchSimilar(placeId).then((list) => { if (!cancelled) setPlaces(list); });
    return () => { cancelled = true; };
  }, [placeId]);

  if (!places.length) return null;

  return (
    <section className="block">
      <div className="head">
        <div>
          <h2>Địa điểm tương tự</h2>
          <p className="muted">Do mô hình gợi ý chọn, trong bán kính 10 km.</p>
        </div>
      </div>

      <PlaceGrid places={places} {...gridProps} />
    </section>
  );
}
