export function createDateIdeasRepository(db) {
  const ideas = db.prepare("SELECT id, title, description FROM date_ideas ORDER BY position, id");
  const idea = db.prepare("SELECT id, title, description FROM date_ideas WHERE id = ?");
  const stops = db.prepare(
    `SELECT s.idea_id, s.start_time, p.id AS place_id, p.name, p.category, p.area, p.city, p.rating, p.review_count
       FROM date_idea_stops s JOIN places_view p ON p.id = s.place_id
      ORDER BY s.idea_id, s.position`
  );
  const stopPlaceIds = db.prepare("SELECT place_id FROM date_idea_stops WHERE idea_id = ? ORDER BY position");

  const withStops = (rows, allStops) =>
    rows.map((r) => ({
      id: r.id,
      title: r.title,
      description: r.description,
      stops: allStops
        .filter((s) => s.idea_id === r.id)
        .map((s) => ({
          time: s.start_time,
          place: {
            id: s.place_id, name: s.name, category: s.category, area: s.area, city: s.city,
            rating: s.rating, reviewCount: s.review_count,
          },
        })),
    }));

  return {
    list: () => withStops(ideas.all(), stops.all()),
    findById(id) {
      const row = idea.get(id);
      return row ? withStops([row], stops.all())[0] : null;
    },
    placeIdsFor: (id) => stopPlaceIds.all(id).map((r) => r.place_id),
  };
}
