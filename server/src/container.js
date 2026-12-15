import { createRepositories } from "./repositories/index.js";
import { createServices } from "./services/index.js";
import { createMlClient } from "./clients/mlClient.js";
import { createRecommendationsRepository } from "./repositories/recommendations.repository.js";
import { createRecommendationsService } from "./services/recommendations.service.js";

export function createContainer({ db, config, fetchImpl }) {
  const repos = createRepositories(db);
  const services = createServices({ db, repos, config, fetchImpl });
  // Recommendations (spec 004): calls the ML API; fetchImpl is injected in tests.
  const ml = createMlClient({ ...config.ml, fetchImpl });
  services.recommendations = createRecommendationsService({ repo: createRecommendationsRepository(db), ml });
  return { repos, services };
}
