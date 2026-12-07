
import {
  IDEAS,
  PLACES
} from '../data/places';

export default function DateIdeasPage({
  onSavePlan
}) {
  return (
    <div className="wrap page">

      <div>
        <h1>Date Ideas</h1>

        <p className="muted">
          Ready-made plans. Save a whole one to your favorites.
        </p>
      </div>

      <div className="ideas">

        {IDEAS.map(
          ([title, description, stops]) => (
            <article
              className="card panel"
              key={title}
            >

              <h2>{title}</h2>

              <p className="muted">
                {description}
              </p>

              <ol className="plan">

                {stops.map(([time, id]) => {
                  const place = PLACES[id - 1];

                  return (
                    <li key={`${time}-${id}`}>

                      <time>{time}</time>

                      <div>
                        <a href={`#place-${id}`}>
                          <b>{place.name}</b>
                        </a>

                        <div className="muted">
                          {place.cat}, {place.area}
                        </div>
                      </div>

                    </li>
                  );
                })}

              </ol>

              <div className="actions">

                <button
                  className="btn sm"
                  onClick={() => onSavePlan(stops)}
                >
                  Save this plan
                </button>

              </div>

            </article>
          )
        )}

      </div>
    </div>
  );
}
