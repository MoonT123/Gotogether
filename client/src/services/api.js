const API_BASE = (import.meta.env?.VITE_API_URL?.trim() || "/api").replace(/\/+$/, "");
const TOKEN_KEY = "gt_token";

export const getToken = () => localStorage.getItem(TOKEN_KEY);
export const setToken = (token) => (token ? localStorage.setItem(TOKEN_KEY, token) : localStorage.removeItem(TOKEN_KEY));

export class ApiError extends Error {
  constructor(message, status, errors) {
    super(message);
    this.status = status;
    this.errors = errors;
  }
}

export async function request(path, { method = "GET", body, params } = {}) {
  const query = params
    ? "?" + new URLSearchParams(Object.entries(params).filter(([, v]) => v !== undefined && v !== null && v !== "")).toString()
    : "";
  const token = getToken();
  let response;
  try {
    response = await fetch(`${API_BASE}${path}${query}`, {
      method,
      headers: {
        ...(body !== undefined && { "Content-Type": "application/json" }),
        ...(token && { Authorization: `Bearer ${token}` }),
      },
      body: body !== undefined ? JSON.stringify(body) : undefined,
    });
  } catch (error) {
    throw new ApiError(
      "Không kết nối được máy chủ API. Hãy chạy máy chủ bằng lệnh npm run dev rồi thử lại.",
      0,
      error
    );
  }

  if (response.status === 204) return null;
  let json;
  try {
    json = await response.json();
  } catch (error) {
    const message = response.ok
      ? "Máy chủ API trả về dữ liệu không hợp lệ."
      : `API trả về phản hồi không hợp lệ (HTTP ${response.status}). Hãy kiểm tra máy chủ backend rồi thử lại.`;
    throw new ApiError(message, response.status, error);
  }
  if (!response.ok) {
    const message = (json?.message === "Internal server error" && typeof json?.detail === "string"
      ? json.detail
      : json?.message)
      || (typeof json?.detail === "string" ? json.detail : null)
      || json?.error
      || `Yêu cầu API thất bại (HTTP ${response.status}).`;
    throw new ApiError(message, response.status, json?.errors || json?.detail);
  }
  return json; // { success, data, meta? }
}

// Auth endpoints return { data: { token, user } }; keep the token for later calls.
async function startSession(promise) {
  const json = await promise;
  setToken(json.data.token);
  return json.data.user;
}

export const getApiHealth = () => request("/health");

// Auth & profile
export const register = (fields) => startSession(request("/auth/register", { method: "POST", body: fields }));
export const login = (email, password) => startSession(request("/auth/login", { method: "POST", body: { email, password } }));
export const loginWithGoogle = (idToken) => startSession(request("/auth/google", { method: "POST", body: { idToken } }));
export const forgotPassword = (email) => request("/auth/forgot-password", { method: "POST", body: { email } });
export const resetPassword = (token, newPassword) => startSession(request("/auth/reset-password", { method: "POST", body: { token, newPassword } }));
export const logout = async () => {
  const token = getToken();
  // Clear local state immediately so route changes cannot reuse a stale session.
  setToken(null);
  if (!token) return;
  const response = await fetch(`${API_BASE}/auth/logout`, {
    method: "POST",
    headers: { Authorization: `Bearer ${token}` },
  });
  if (!response.ok && response.status !== 401) {
    const json = await response.json().catch(() => null);
    throw new ApiError(json?.message || "Could not revoke the session on the server.", response.status);
  }
};
export const getMe = async () => (await request("/users/me")).data;
export const updateMe = async (fields) => (await request("/users/me", { method: "PATCH", body: fields })).data;
export const changePassword = (currentPassword, newPassword) =>
  startSession(request("/users/me/password", { method: "PUT", body: { currentPassword, newPassword } }));

// Places (params: q, city, category, price, minRating, sort, page, limit)
export const getPlaces = (params) => request("/places", { params });
export const getFeaturedPlaces = (limit) => request("/places/featured", { params: { limit } });
export const getLovedPlaces = (limit) => request("/places/loved", { params: { limit } });
export const getSimilarPlaces = (id, params) => request(`/places/${id}/similar`, { params });
export const getPlace = (id) => request(`/places/${id}`);
export const getRoute = (id, { lat, lng }) => request(`/places/${id}/route`, { params: { from: `${lat},${lng}` } });
export const getCategories = () => request("/categories");
export const getCities = () => request("/cities");

// ML recommendations
export const getRecommendations = ({ lat, lng, radiusKm = 3, k = 6, preferences = [], venue }) =>
  request("/recommendations", {
    params: {
      lat,
      lng,
      radius_km: radiusKm,
      k,
      preferences: preferences.join(","),
      venue,
    },
  });

// Reviews
export const getReviews = (placeId, params) => request(`/places/${placeId}/reviews`, { params });
export const postReview = (placeId, rating, comment) => request(`/places/${placeId}/reviews`, { method: "POST", body: { rating, comment } });
export const updateReview = (id, rating, comment) => request(`/reviews/${id}`, { method: "PUT", body: { rating, comment } });
export const deleteReview = (id) => request(`/reviews/${id}`, { method: "DELETE" });

// Favorites & date ideas
export const getFavorites = (params) => request("/favorites", { params });
export const addFavorite = (placeId) => request(`/favorites/${placeId}`, { method: "PUT" });
export const removeFavorite = (placeId) => request(`/favorites/${placeId}`, { method: "DELETE" });
export const getDateIdeas = () => request("/date-ideas");
export const saveDateIdea = (id) => request(`/date-ideas/${id}/save`, { method: "POST" });
