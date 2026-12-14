import { emptyArt } from '../utils/illustrations';

import Illustration from '../components/Illustration';
import PlaceGrid from '../components/PlaceGrid';

export default function FavoritesPage({
  user,
  loading,
  favoritePlaces,
  favorites,
  isFavorite,
  onToggleFavorite
}) {
  if (!user) {
    return (
      <div className="wrap page">
        <div>
          <h1>My Favorites</h1>
          <p className="muted">Log in to view and save your favorite date spots.</p>
        </div>

        <div className="card empty">
          <Illustration html={emptyArt} />
          <h2>Sign in to save places</h2>
          <p className="muted">
            Your favorites are saved to your GoTogether account.
          </p>
          <a className="btn" href="#login">
            Log In
          </a>
        </div>
      </div>
    );
  }

  return (
    <div className="wrap page">

      <div>
        <h1>My Favorites</h1>

        <p className="muted">
          {favoritePlaces.length
            ? `${favoritePlaces.length} saved for your next dates.`
            : 'Your saved date spots live here.'}
        </p>
      </div>

      {loading && !favoritePlaces.length ? (
        <div className="card empty">
          <p className="muted">Loading your favorites…</p>
        </div>
      ) : favoritePlaces.length ? (
        <PlaceGrid
          places={favoritePlaces}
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
