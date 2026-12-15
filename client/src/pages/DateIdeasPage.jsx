import { useCallback, useEffect, useState } from 'react';
import { getDateIdeas } from '../services/api';
import { fetchPlaces } from '../services/placesService';

function buildRealDateIdeas(cafes, restaurants) {
  const pick = (arr, idx) => arr[idx] || null;
  const plans = [];

  if (cafes.length >= 1 && restaurants.length >= 2) {
    plans.push({
      id: 'curated-saigon-evening',
      fromApi: false,
      title: 'Coffee & Dinner in Ho Chi Minh City',
      description: 'Start with a top-rated café, then enjoy dinner and late dessert.',
      stops: [
        { time: '16:00', place: pick(cafes, 0) },
        { time: '18:30', place: pick(restaurants, 0) },
        { time: '21:00', place: pick(restaurants, 1) }
      ].filter((s) => s.place)
    });
  }

  if (cafes.length >= 3 && restaurants.length >= 3) {
    plans.push({
      id: 'curated-weekend-chill',
      fromApi: false,
      title: 'Slow Weekend Café Hop & Feast',
      description: 'Morning specialty coffee, a hearty lunch and an evening hangout.',
      stops: [
        { time: '09:00', place: pick(cafes, 1) },
        { time: '12:00', place: pick(restaurants, 2) },
        { time: '19:30', place: pick(cafes, 2) }
      ].filter((s) => s.place)
    });
  }

  if (cafes.length >= 4 && restaurants.length >= 4) {
    plans.push({
      id: 'curated-sunset-date',
      fromApi: false,
      title: 'Sunset Drinks & Late Bites',
      description: 'Relax over drinks before heading to a favorite neighborhood kitchen.',
      stops: [
        { time: '17:00', place: pick(cafes, 3) },
        { time: '19:30', place: pick(restaurants, 3) }
      ].filter((s) => s.place)
    });
  }

  return plans;
}

export default function DateIdeasPage({
  onSavePlan
}) {
  const [ideas, setIdeas] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadIdeas = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await getDateIdeas();
      const apiIdeas = (res.data || []).map((idea) => ({
        ...idea,
        fromApi: true
      }));

      if (apiIdeas.length > 0) {
        setIdeas(apiIdeas);
      } else {
        const [cafesRes, restaurantsRes] = await Promise.all([
          fetchPlaces({ category: 'Coffee Shops', sort: 'popular', limit: 6 }),
          fetchPlaces({ category: 'Restaurants', sort: 'popular', limit: 6 })
        ]);
        setIdeas(buildRealDateIdeas(cafesRes.items, restaurantsRes.items));
      }
    } catch (err) {
      setError(err.message || 'Unable to load date ideas.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadIdeas();
  }, [loadIdeas]);

  return (
    <div className="wrap page">

      <div>
        <h1>Date Ideas</h1>

        <p className="muted">
          Ready-made plans built from real places. Save a whole one to your favorites.
        </p>
      </div>

      {loading ? (
        <div className="card empty">
          <p className="muted">Loading date ideas…</p>
        </div>
      ) : error ? (
        <div className="card empty">
          <p className="err">{error}</p>
          <button className="btn sm" onClick={loadIdeas}>
            Try again
          </button>
        </div>
      ) : ideas.length ? (
        <div className="ideas">
          {ideas.map((idea) => (
            <article
              className="card panel"
              key={idea.id || idea.title}
            >

              <h2>{idea.title}</h2>

              <p className="muted">
                {idea.description}
              </p>

              <ol className="plan">

                {(idea.stops || []).map((stop, idx) => (
                  <li key={`${stop.time}-${stop.place?.id || idx}`}>

                    <time>{stop.time}</time>

                    <div>
                      <a href={`#place-${stop.place.id}`}>
                        <b>{stop.place.name}</b>
                      </a>

                      <div className="muted">
                        {[stop.place.category, stop.place.area].filter(Boolean).join(', ')}
                      </div>
                    </div>

                  </li>
                ))}

              </ol>

              <div className="actions">

                <button
                  className="btn sm"
                  onClick={() => onSavePlan(idea)}
                >
                  Save this plan
                </button>

              </div>

            </article>
          ))}
        </div>
      ) : (
        <div className="card empty">
          <h2>No date ideas available yet</h2>
          <p className="muted">
            Explore the catalogue to pick your own favorite stops.
          </p>
          <a className="btn sm" href="#explore">
            Explore places
          </a>
        </div>
      )}
    </div>
  );
}
