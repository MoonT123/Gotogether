import { useEffect, useState } from "react";
import { getPlaces } from "../services/api";

/** Loads places from the API. `params` can contain q, city, category, price, minRating, sort, page, limit. */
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
      .then((json) => { if (!cancelled) { setPlaces(json.data); setMeta(json.meta); setError(""); } })
      .catch((err) => { if (!cancelled) setError(err.message); })
      .finally(() => { if (!cancelled) setLoading(false); });
    return () => { cancelled = true; };
  }, [key]);

  return { places, meta, loading, error };
}
