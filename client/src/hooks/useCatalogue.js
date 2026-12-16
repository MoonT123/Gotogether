import { useEffect, useState } from 'react';

import {
  getCategories,
  getCities,
  getDateIdeas,
  getPlace
} from '../services/api';

import { toUiPlace } from '../services/placeAdapter';
import { CATS } from '../utils/illustrations';

const cache = new Map();

function useAsync(load, key, cacheKey) {
  const [state, setState] = useState(() =>
    cacheKey && cache.has(cacheKey)
      ? { data: cache.get(cacheKey), loading: false, error: '' }
      : { data: null, loading: true, error: '' }
  );

  useEffect(() => {
    if (cacheKey && cache.has(cacheKey)) return undefined;

    let cancelled = false;
    setState((current) => ({ ...current, loading: true }));

    load()
      .then((data) => {
        if (cacheKey) cache.set(cacheKey, data);
        if (!cancelled) setState({ data, loading: false, error: '' });
      })
      .catch((err) => {
        if (!cancelled) {
          setState({ data: null, loading: false, error: err.message || 'Request failed' });
        }
      });

    return () => {
      cancelled = true;
    };
  }, [key]);

  return state;
}


export function useCities() {
  const { data } = useAsync(
    () => getCities().then((json) => json.data.map((city) => city.name)),
    'cities',
    'cities'
  );
  return data || [];
}

export function useCategories() {
  const { data, loading } = useAsync(
    () =>
      getCategories().then((json) =>
        CATS.map((name) => ({
          name,
          placeCount: json.data.find((category) => category.name === name)?.placeCount ?? 0
        }))
      ),
    'categories',
    'categories'
  );

  const categories = data || CATS.map((name) => ({ name, placeCount: null }));
  return { categories, loading };
}

export function usePlace(id) {
  return useAsync(
    () => getPlace(id).then((json) => toUiPlace(json.data)),
    String(id)
  );
}

export function usePlacesByIds(ids) {
  const { data, loading, error } = useAsync(
    () =>
      Promise.all(
        ids.map((id) =>
          getPlace(id)
            .then((json) => toUiPlace(json.data))
            .catch(() => null)
        )
      ).then((list) => list.filter(Boolean)),
    ids.join(',')
  );
  return { places: ids.length ? data || [] : [], loading: ids.length ? loading : false, error };
}

export function useDateIdeas() {
  return useAsync(() => getDateIdeas().then((json) => json.data), 'ideas');
}