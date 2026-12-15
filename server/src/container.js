import { createRepositories } from "./repositories/index.js";
import { createServices } from "./services/index.js";

export function createContainer({ db, config, fetchImpl }) {
  const repos = createRepositories(db);
  const services = createServices({ db, repos, config, fetchImpl });
  return { repos, services };
}
