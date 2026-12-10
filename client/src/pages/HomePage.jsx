
import {
  CATS,
  ICON,
  scene,
  art
} from '../utils/illustrations';

import { PLACES } from '../data/places';

import Illustration from '../components/Illustration';
import SearchBar from '../components/SearchBar';
import PlaceGrid from '../components/PlaceGrid';

export default function HomePage({
  favorites,
  isFavorite,
  onToggleFavorite,
  onSearch
}) {
  return (
    <>
      <div className="hero">

        <Illustration
          html={scene()}
          className="scene-holder"
        />

        <div className="wrap">

          <h1>
            Make Every Date a Little Adventure!
          </h1>

          <p>
            Discover lovely places and create
            unforgettable memories together.
          </p>

          <SearchBar onSearch={onSearch} />

        </div>
      </div>

      <div className="wrap">

        <section className="block">

          <div className="head">
            <div>
              <h2>
                What are you in the mood for?
              </h2>

              <p>
                Pick a category to start planning.
              </p>
            </div>
          </div>

          <div className="cats">

            {CATS.map((cat) => (
              <button
                className="card cat"
                key={cat}
                data-category={cat}
                onClick={() => onSearch({ cat })}
              >
                <Illustration
                  html={`<svg viewBox="0 0 100 100" aria-hidden="true">${ICON[cat]}</svg>`}
                />

                <span>{cat}</span>

                <small>
                  {PLACES.filter(
                    (place) => place.cat === cat
                  ).length}{' '}
                  places
                </small>
              </button>
            ))}

          </div>
        </section>

        <section className="block">

          <div className="head">

            <div>
              <h2>Featured Places</h2>

              <p>
                Highly rated spots for your next date.
              </p>
            </div>

            <a className="link" href="#explore">
              See all places →
            </a>

          </div>

          <PlaceGrid
            places={[...PLACES]
              .sort((a, b) => b.rating - a.rating)
              .slice(0, 4)}
            favorites={favorites}
            isFavorite={isFavorite}
            onToggleFavorite={onToggleFavorite}
          />

        </section>

      </div>
    </>
  );
}
