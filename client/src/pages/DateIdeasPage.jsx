import { useDateIdeas } from '../hooks/useCatalogue';
import { categoryLabel, placeLabel } from '../data/places';

const IDEA_TRANSLATIONS = {
  'Slow Sunday in Saigon': ['Chủ nhật thong thả ở Sài Gòn', 'Một ngày nhẹ nhàng với cà phê, đạp xe ven sông và xem phim.'],
  'Hanoi, hand in hand': ['Nắm tay nhau dạo Hà Nội', 'Cùng làm một món đồ nhỏ, rồi dùng bữa và ngắm sao.'],
  'Misty Da Lat morning': ['Sớm mai Đà Lạt mờ sương', 'Thưởng thức cà phê thơm rồi dạo bước giữa rừng thông.'],
  'Da Nang by the sea': ['Đêm biển Đà Nẵng', 'Thưởng thức hải sản gần bãi biển rồi ngắm thành phố từ vòng quay đêm.']
};

export default function DateIdeasPage({
  onSavePlan
}) {
  const { data: ideas, loading, error } = useDateIdeas();

  return (
    <div className="wrap page">

      <div>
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

            <h2>{IDEA_TRANSLATIONS[idea.title]?.[0] || idea.title}</h2>

            <p className="muted">
              {IDEA_TRANSLATIONS[idea.title]?.[1] || idea.description}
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
                      {categoryLabel(place.category)}, {placeLabel(place.area)}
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
                Lưu kế hoạch này
              </button>

            </div>

          </article>
        ))}

      </div>
    </div>
  );
}