import PlaceCard from './PlaceCard';

export default function PlaceGrid({
  places,
  favorites,
  isFavorite,
  onToggleFavorite,
  mode
}) {
  return (
    <div className="grid">
      {places.map((place) => (
        <PlaceCard
          key={place.id}
          place={place}
          isFavorite={isFavorite(place.id)}
          onToggleFavorite={onToggleFavorite}
          mode={mode}
        />
      ))}
    </div>
  );
}
