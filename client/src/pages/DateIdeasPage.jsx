import { useDateIdeas } from '../hooks/useCatalogue';

export default function DateIdeasPage({
  onSavePlan
}) {
  const { data: ideas, loading, error } = useDateIdeas();

  return (
    <div className="wrap page">

      <div>
        <h1>Date Ideas</h1>

        <p className="muted">
          Ready-made plans. Save a whole one to your favorites.
        </p>
      </div>

      {loading && <p className="muted">Loading date ideas…</p>}

      {error && (
        <div className="card empty">
          <h3>Cannot load date ideas</h3>
          <p className="muted">{error}</p>
        </div>
      )}

      {ideas && ideas.length === 0 && (
        <div className="card empty">
          <h3>No date ideas yet</h3>

          <p className="muted">
            Plans will appear here once they are added to the database.
          </p>

          <a className="btn" href="#explore">
            Explore places
          </a>
        </div>
      )}

      <div className="ideas">

        {(ideas || []).map((idea) => (
          <article
            className="card panel"
            key={idea.id}
          >

            <h2>{idea.title}</h2>

            <p className="muted">
              {idea.description}
            </p>

            <ol className="plan">

              {idea.stops.map(({ time, place }) => (
                <li key={`${time}-${place.id}`}>

                  <time>{time}</time>

                  <div>
                    <a href={`#place-${place.id}`}>
                      <b>{place.name}</b>
                    </a>

                    <div className="muted">
                      {place.category}, {place.area}
                    </div>
                  </div>

                </li>
              ))}

            </ol>

            <div className="actions">

              <button
                className="btn sm"
                onClick={() =>
                  onSavePlan(idea.stops.map((stop) => stop.place.id))
                }
              >
                Save this plan
              </button>

            </div>

          </article>
        ))}

      </div>
    </div>
  );
}
