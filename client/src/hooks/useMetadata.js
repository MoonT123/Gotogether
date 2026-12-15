import { useEffect, useState } from 'react';
import { getCategories, getCities } from '../services/api';

let cachedMetadata = null;
let pendingRequest = null;

async function loadMetadata() {
  if (cachedMetadata) return cachedMetadata;
  if (!pendingRequest) {
    pendingRequest = Promise.all([getCategories(), getCities()])
      .then(([catRes, cityRes]) => {
        const result = {
          categories: catRes.data || [],
          cities: cityRes.data || []
        };
        cachedMetadata = result;
        return result;
      })
      .finally(() => {
        pendingRequest = null;
      });
  }
  return pendingRequest;
}

export function useMetadata() {
  const [categories, setCategories] = useState(() => cachedMetadata?.categories || []);
  const [cities, setCities] = useState(() => cachedMetadata?.cities || []);
  const [loading, setLoading] = useState(!cachedMetadata);
  const [error, setError] = useState('');

  useEffect(() => {
    let cancelled = false;

    loadMetadata()
      .then((data) => {
        if (!cancelled) {
          setCategories(data.categories);
          setCities(data.cities);
          setError('');
        }
      })
      .catch((err) => {
        if (!cancelled) setError(err.message || 'Failed to load filters');
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, []);

  return { categories, cities, loading, error };
}
