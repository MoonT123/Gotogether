import { useDateIdeas } from '../hooks/useCatalogue';
import { categoryLabel, placeLabel } from '../data/places';
import { ideaText, ideaTitle } from '../utils/ideas';
import { toUiPlace } from '../services/placeAdapter';
import Cover from '../components/Cover';

export default function DateIdeasPage({
  onSavePlan
}) {
  const { data: ideas, loading, error } = useDateIdeas();

  return (
    <div className="wrap page">

      <div className="page-head">
        <h1>Ý tưởng hẹn hò</h1>

        <p className="muted">
          Những kế hoạch có sẵn để bạn lưu lại và cùng nhau trải nghiệm.
        </p>
      </div>

      {loading && <p className="muted">Đang tải ý tưởng hẹn hò…</p>}

      {error && (
        <div className="card empty">
          <h3>Không thể tải ý tưởng hẹn hò</h3>
          <p className="muted">{error}</p>
        </div>
      )}

      {ideas && ideas.length === 0 && (
        <div className="card empty">
          <h3>Chưa có ý tưởng hẹn hò</h3>

          <p className="muted">
            Các kế hoạch mới sẽ xuất hiện tại đây khi được cập nhật.
          </p>

          <a className="btn" href="#explore">
            Khám phá địa điểm
          </a>
        </div>
      )}

      <div className="ideas">

        {(ideas || []).map((idea) => (
          <article
            className="card panel"
            key={idea.id}
          >

            <h2>{ideaTitle(idea)}</h2>

            <p className="muted">
              {ideaText(idea)}
            </p>

            <ol className="plan">

              {idea.stops.map(({ time, place }) => (
                <li key={`${time}-${place.id}`}>

                  <time>{time}</time>

                  <a className="stop" href={`#place-${place.id}`}>
                    <Cover place={toUiPlace(place)} className="cv-thumb" />

                    <span>
                      <b>{place.name}</b>
                      <small className="muted">
                        {categoryLabel(place.category)}, {placeLabel(place.area)}
                      </small>
                    </span>
                  </a>

                </li>
              ))}

            </ol>

            <div className="actions">

              <button
                className="btn sm"
                onClick={() =>
                  onSavePlan(idea.id)
                }
              >
                Lưu kế hoạch này
              </button>

            </div>

          </article>
        ))}

      </div>
    </div>
  );
}