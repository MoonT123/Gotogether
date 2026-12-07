
import { PLACES } from '../data/places';

import { emptyArt } from '../utils/illustrations';

import Illustration from '../components/Illustration';
import PlaceGrid from '../components/PlaceGrid';

export default function FavoritesPage({
  favorites,
  isFavorite,
  onToggleFavorite
}) {
  const list = favorites
    .map((id) => PLACES.find((place) => place.id === id))
    .filter(Boolean);

  return (
    <div className="wrap page">

      <div>
        <h1>My Favorites</h1>

        <p className="muted">
          {list.length
            ? `${list.length} saved for your next dates.`
            : 'Your saved date spots live here.'}
        </p>
      </div>

      {list.length ? (
        <PlaceGrid
          places={list}
          favorites={favorites}
          isFavorite={isFavorite}
          onToggleFavorite={onToggleFavorite}
          mode="fav"
        />
      ) : (
        <div className="card empty">

          <Illustration html={emptyArt} />

          <h2>No favorites yet</h2>

          <p className="muted">
            Tap the heart on any place to save it for later.
          </p>

          <a className="btn" href="#explore">
            Explore places
          </a>

        </div>
      )}

    </div>
  );
}
