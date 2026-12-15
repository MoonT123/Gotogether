import { withTransaction } from "../config/db.js";
import { notFound } from "../utils/errors.js";

export function createDateIdeasService({ db, repos }) {
  const { dateIdeas, favorites } = repos;

  return {
    list: () => dateIdeas.list(),

    get(id) {
      const idea = dateIdeas.findById(id);
      if (!idea) throw notFound("Date idea not found");
      return idea;
    },

    /** "Save this plan": adds every place of the plan to the user's favorites. */
    save(id, userId) {
      if (!dateIdeas.findById(id)) throw notFound("Date idea not found");
      return withTransaction(db, () => {
        let added = 0;
        for (const placeId of dateIdeas.placeIdsFor(id)) if (favorites.add(userId, placeId)) added += 1;
        return { ideaId: id, added, count: favorites.count(userId) };
      });
    },
  };
}
