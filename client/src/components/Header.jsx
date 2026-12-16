import { Compass, Heart, House, Lightbulb, UserRound } from 'lucide-react';

import Logo from './Logo';

const NAV = [
  ['home', 'Trang chủ', House],
  ['explore', 'Khám phá', Compass],
  ['ideas', 'Ý tưởng hẹn hò', Lightbulb],
  ['favorites', 'Yêu thích', Heart]
];

export default function Header({ user, favoriteCount, activeRoute }) {
  const accountRoute = user ? 'profile' : 'login';
  const onAccount = ['profile', 'login', 'register'].includes(activeRoute);

  return (
    <>
      <header className="site-header">
        <div className="wrap">
          <Logo />

          <nav aria-label="Điều hướng chính">
            {NAV.map(([route, label]) => (
              <a
                key={route}
                href={`#${route}`}
                aria-current={activeRoute === route ? 'page' : undefined}
              >
                {label}
                {route === 'favorites' && favoriteCount > 0 && (
                  <span className="badge">{favoriteCount}</span>
                )}
              </a>
            ))}
          </nav>

          <div className="header-user">
            {user ? (
              <a className="user" href="#profile" aria-label="Trang cá nhân">
                <span className="avatar">
                  {user.photo ? (
                    <img src={user.photo} alt="" />
                  ) : (
                    user.name?.trim()?.[0]?.toUpperCase()
                  )}
                </span>
                <span className="user-name">{user.name?.trim().split(/\s+/).pop()}</span>
              </a>
            ) : (
              <>
                <a className="btn ghost sm" href="#login">Đăng nhập</a>
                <a className="btn sm" href="#register">Tạo tài khoản</a>
              </>
            )}
          </div>
        </div>
      </header>

      <nav className="tabbar" aria-label="Điều hướng nhanh">
        {[...NAV, [accountRoute, user ? 'Tài khoản' : 'Đăng nhập', UserRound]].map(
          ([route, label, Icon]) => {
            const current =
              route === accountRoute ? onAccount : activeRoute === route;
            return (
              <a
                key={route}
                href={`#${route}`}
                aria-current={current ? 'page' : undefined}
              >
                <span className="tab-icon">
                  <Icon size={22} strokeWidth={current ? 2.3 : 1.8} aria-hidden="true" />
                  {route === 'favorites' && favoriteCount > 0 && (
                    <span className="badge">{favoriteCount}</span>
                  )}
                </span>
                <span>{label === 'Ý tưởng hẹn hò' ? 'Ý tưởng' : label}</span>
              </a>
            );
          }
        )}
      </nav>
    </>
  );
}
