<<<<<<< HEAD
import { useCallback, useEffect, useState } from 'react';
import { fetchPlaces } from '../services/placesService';

/** Loads places from the backend API. `params` can contain q, city, category, price, minRating, sort, page, limit. */
export function usePlaces(params = {}) {
  const [places, setPlaces] = useState([]);
  const [meta, setMeta] = useState({ page: 1, limit: 24, total: 0, totalPages: 1 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [reloadKey, setReloadKey] = useState(0);
  const key = JSON.stringify(params);

  const reload = useCallback(() => {
    setReloadKey((k) => k + 1);
  }, []);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);

    fetchPlaces(JSON.parse(key))
      .then(({ items, meta: nextMeta }) => {
        if (!cancelled) {
          setPlaces(items);
          setMeta(nextMeta);
          setError('');
        }
      })
      .catch((err) => {
        if (!cancelled) {
          setError(err.message || 'Unable to load places.');
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [key, reloadKey]);

  return { places, meta, loading, error, reload };
=======
import { useEffect, useState } from "react";
import { getPlaces } from "../services/api";
import { toUiPlace } from "../services/placeAdapter";

export function usePlaces(params = {}) {
  const [places, setPlaces] = useState([]);
  const [meta, setMeta] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const key = JSON.stringify(params);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    getPlaces(JSON.parse(key))
      .then((json) => {
        if (cancelled) return;
        setPlaces(json.data.map(toUiPlace));
        setMeta(json.meta);
        setError("");
      })
      .catch((err) => { if (!cancelled) setError(err.message); })
      .finally(() => { if (!cancelled) setLoading(false); });
    return () => { cancelled = true; };
  }, [key]);

  return { places, meta, loading, error };
>>>>>>> 7f1c4ffe817425cdbbb00106327b4d01ec2ba0b2
}
