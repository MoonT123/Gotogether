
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

        <nav aria-label="Điều hướng chính">
          {[
            ['home', 'Trang chủ'],
            ['explore', 'Khám phá'],
            ['ideas', 'Ý tưởng hẹn hò'],
            ['favorites', 'Đã yêu thích']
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
              aria-label="Trang cá nhân"
            >
              <span className="avatar">
                {user.photo ? (
                  <img src={user.photo} alt="" />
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
              Đăng nhập
            </a>
          )}
        </div>

      </div>
    </header>
  );
}
