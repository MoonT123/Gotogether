import { Star } from 'lucide-react';

import { categoryLabel, placeLabel } from '../data/places';
import Cover from './Cover';

/** A sample evening: time, place, rating. It shows what the product makes. */
export default function PlanPreview({ title, stops }) {
  if (!stops.length) return null;

  return (
    <aside className="plan-card" aria-label="Ví dụ một buổi hẹn">
      <div className="plan-card-head">
        <b>{title}</b>
        <span>{stops.length} điểm dừng</span>
      </div>

      <ol>
        {stops.map(({ time, place }) => (
          <li key={`${time}-${place.id}`}>
            <time>{time}</time>
            <a href={`#place-${place.id}`}>
              <Cover place={place} className="cv-thumb" />
              <span className="plan-stop">
                <b>{place.name}</b>
                <small>
                  {categoryLabel(place.cat)}
                  {place.area ? `, ${placeLabel(place.area)}` : ''}
                </small>
              </span>
              {place.rating > 0 && place.n > 0 && (
                <span className="plan-rate">
                  <Star size={13} fill="currentColor" aria-hidden="true" />
                  {place.rating.toFixed(1)}
                </span>
              )}
            </a>
          </li>
        ))}
      </ol>
    </aside>
  );
}
