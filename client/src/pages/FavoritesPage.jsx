import { usePlacesByIds } from '../hooks/useCatalogue';

import { emptyArt } from '../utils/illustrations';

import Illustration from '../components/Illustration';
import PlaceGrid from '../components/PlaceGrid';

export default function FavoritesPage({
  favorites,
  isFavorite,
  onToggleFavorite
}) {
  const { places: list, loading } = usePlacesByIds(favorites);

  return (
    <div className="wrap page">

      <div>
        <h1>My Favorites</h1>

        <p className="muted">
          {list.length
            ? `${list.length} saved for your next dates.`
            : loading
              ? 'Loading your favorites…'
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
      ) : loading ? null : (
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
