
import React, { useState } from 'react';

import { art } from '../utils/illustrations';

import Illustration from './Illustration';

export function Gallery({ place }) {
  const [selected, setSelected] = useState(0);

  const views = [
    'Góc nhìn phía trước',
    'Chi tiết đặc trưng',
    'Khung cảnh buổi tối',
    'Trên đường đến đây'
  ];

  return (
    <section className="card panel">

      <h2>Thư viện ảnh</h2>

      <div className="cover">
        <Illustration
          html={art(place, selected, 1)}
        />
      </div>

      <div className="gallery">
        {views.map((view, index) => (
          <button
            key={view}
            type="button"
            aria-pressed={selected === index}
            aria-label={view}
            onClick={() => setSelected(index)}
          >
            <Illustration
              html={art(place, index)}
            />
          </button>
        ))}
      </div>

      <p className="muted">
        {views[selected]}. Chọn ảnh để xem cỡ lớn.
      </p>

    </section>
  );
}
