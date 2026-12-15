<<<<<<< HEAD

=======
>>>>>>> 7f1c4ffe817425cdbbb00106327b4d01ec2ba0b2
import Illustration from './Illustration';
import { logo } from '../utils/illustrations';

export default function Header({
  user,
  favoriteCount,
  activeRoute
}) {
  return (
    <header>
      <div className="wrap">

        <a className="logo" href="#home">
          <Illustration html={logo} />
          GoTogether
        </a>

        <nav aria-label="Main">
          {[
            ['home', 'Home'],
            ['explore', 'Explore'],
            ['ideas', 'Date Ideas'],
            ['favorites', 'Favorites']
          ].map(([route, label]) => (
            <a
              key={route}
              href={`#${route}`}
              aria-current={
                activeRoute === route
                  ? 'page'
                  : undefined
              }
            >
              {label}

              {route === 'favorites' &&
                favoriteCount > 0 && (
                  <span className="badge">
                    {favoriteCount}
                  </span>
                )}
            </a>
          ))}
        </nav>

        <div className="user">
          {user ? (
            <a
              className="user"
              href="#profile"
              aria-label="My profile"
            >
              <span className="avatar">
<<<<<<< HEAD
                {user.avatar || user.photo ? (
                  <img src={user.avatar || user.photo} alt="" />
=======
                {user.photo ? (
                  <img src={user.photo} alt="" />
>>>>>>> 7f1c4ffe817425cdbbb00106327b4d01ec2ba0b2
                ) : (
                  user.name?.trim()?.[0]?.toUpperCase()
                )}
              </span>

              <span>
                {user.name?.trim().split(/\s+/).pop()}
              </span>
            </a>
          ) : (
            <a className="btn sm" href="#login">
              Log In
            </a>
          )}
        </div>

      </div>
    </header>
  );
}
