const API_BASE = "/api";

export async function getApiHealth() {
  const response = await fetch(`${API_BASE}/health`);
  if (!response.ok) throw new Error("API request failed");
  return response.json();
}

export async function getPlaces() {
  const response = await fetch(`${API_BASE}/places`);
  if (!response.ok) throw new Error("Could not load places");
  return response.json();
}