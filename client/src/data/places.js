export const PRICE_OPTIONS = [
  { value: '', label: 'Any price' },
  { value: 'low', label: 'Under 100k' },
  { value: 'mid', label: '100k – 200k' },
  { value: 'high', label: 'Over 200k' }
];

export const price = (place) => {
  if (place?.min == null || place?.max == null) return 'Price unavailable';
  return `${place.min ? place.min + 'k' : 'Free'} – ${place.max}k ₫`;
};

export const stars = (rating) => {
  const rounded = Math.max(0, Math.min(5, Math.round(Number(rating) || 0)));
  return '★'.repeat(rounded) + '☆'.repeat(5 - rounded);
};
