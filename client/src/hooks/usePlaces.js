import { useEffect, useState } from "react";
import { getPlaces } from "../services/api";

export function usePlaces() {
  const [places, setPlaces] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  useEffect(() => {
    getPlaces().then(setPlaces).catch(err => setError(err.message)).finally(() => setLoading(false));
  }, []);
  return { places, loading, error };
}