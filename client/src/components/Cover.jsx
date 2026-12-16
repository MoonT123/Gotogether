import { useState } from 'react';

import { iconFor, metaFor } from '../utils/categories';

function hash(value) {
  let h = 2166136261;
  for (const char of String(value)) {
    h ^= char.charCodeAt(0);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

/**
 * The picture of a place. A real photo (place.image) when there is one,
 * otherwise a print-style cover made from the category and the place id,
 * so every place looks different but stays on-brand.
 */
export default function Cover({ place, className = '', eager = false }) {
  const [broken, setBroken] = useState(false);

  if (place.image && !broken) {
    return (
      <div className={`cv cv-photo ${className}`}>
        <img
          src={place.image}
          alt=""
          loading={eager ? 'eager' : 'lazy'}
          decoding="async"
          onError={() => setBroken(true)}
        />
      </div>
    );
  }

  const meta = metaFor(place.cat);
  const Icon = iconFor(place);
  const h = hash(place.id ?? place.name);

  return (
    <div
      className={`cv ${className}`}
      aria-hidden="true"
      style={{
        '--field': meta.field,
        '--shape': meta.shape,
        '--dots': meta.dots,
        '--sx': `${8 + (h % 52)}%`,
        '--sy': `${-18 + ((h >> 5) % 36)}%`,
        '--ss': `${44 + ((h >> 9) % 24)}%`,
        '--ang': `${(h >> 13) % 90}deg`,
        '--hue': `${((h >> 17) % 29) - 14}deg`,
        '--tilt': `${((h >> 21) % 25) - 12}deg`
      }}
    >
      <span className="cv-sun" />
      <span className="cv-dots" />
      <Icon className="cv-icon" strokeWidth={1.25} />
    </div>
  );
}
