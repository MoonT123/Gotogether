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
}
