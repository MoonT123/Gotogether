import places from "../data/places.js";

export function getPlaces(_req, res) {
  res.json({ success: true, data: places });
}
export function getPlaceById(req, res) {
  const place = places.find(item => item.id === Number(req.params.id));
  if (!place) return res.status(404).json({ success: false, message: "Place not found" });
  res.json({ success: true, data: place });
}
