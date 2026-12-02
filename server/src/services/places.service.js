// Put database queries and business rules here when a database is added.
export async function findAllPlaces(repository) {
  return repository.findAll();
}
