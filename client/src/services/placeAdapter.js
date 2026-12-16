export function toUiPlace(p) {
  if (!p) return null;
  const hasPrice = Number(p.priceMax) > 0;

  return {
    id: p.id,
    sourceId: p.sourceId ?? null,
    hidePrice: p.hidePrice ?? false,
    name: p.name,
    cat: p.category,
    city: p.city,
    area: p.area,
    rating: Number(p.rating) || 0,
    n: Number(p.reviewCount) || 0,
    min: hasPrice ? Math.round(p.priceMin / 1000) : 0,
    max: hasPrice ? Math.round(p.priceMax / 1000) : 0,
    hours: p.openingHours || 'Not available',
    desc: p.description || '',
    addr: p.address || [p.area, p.city].filter(Boolean).join(', '),
    lat: p.lat ?? null,
    lng: p.lng ?? null,
    distanceKm: p.distanceKm ?? null
  };
}