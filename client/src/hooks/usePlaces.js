
import { useMemo } from 'react';

import { filterPlaces } from '../services/placesService';

export default function usePlaces(filters) {
  return useMemo(
    () => filterPlaces(filters),
    [filters]
  );
}
