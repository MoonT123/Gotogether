import { createRepositories } from "./repositories/index.js";
import { createServices } from "./services/index.js";
<<<<<<< HEAD
=======
import { createMlClient } from "./clients/mlClient.js";
import { createRecommendationsRepository } from "./repositories/recommendations.repository.js";
import { createRecommendationsService } from "./services/recommendations.service.js";
>>>>>>> 7f1c4ffe817425cdbbb00106327b4d01ec2ba0b2

export function createContainer({ db, config, fetchImpl }) {
  const repos = createRepositories(db);
  const services = createServices({ db, repos, config, fetchImpl });
<<<<<<< HEAD
=======
  // Recommendations (spec 004): calls the ML API; fetchImpl is injected in tests.
  const ml = createMlClient({ ...config.ml, fetchImpl });
  services.recommendations = createRecommendationsService({ repo: createRecommendationsRepository(db), ml });
>>>>>>> 7f1c4ffe817425cdbbb00106327b4d01ec2ba0b2
  return { repos, services };
}
