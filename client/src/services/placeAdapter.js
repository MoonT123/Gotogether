export function toUiPlace(p) {
  if (!p) return null;
  // Giá tính bằng nghìn đồng; null = chưa biết. Admin có thể chỉ nhập một đầu giá.
  const thousands = (v) => (Number(v) > 0 ? Math.round(v / 1000) : 0);

  return {
    id: p.id,
    sourceId: p.sourceId ?? null,
    hidePrice: p.hidePrice ?? false,
    name: p.name,
    image: p.imageUrl || null,
    cat: p.category,
    city: p.city,
    area: p.area,
    rating: Number(p.rating) || 0,
    n: Number(p.reviewCount) || 0,
    min: thousands(p.priceMin),
    max: thousands(p.priceMax),
    minUnknown: p.priceMin == null,
    hours: p.openingHours || 'Chưa cập nhật',
    desc: p.description || '',
    addr: p.address || [p.area, p.city].filter(Boolean).join(', '),
    lat: p.lat ?? null,
    lng: p.lng ?? null,
    distanceKm: p.distanceKm ?? null
  };
}