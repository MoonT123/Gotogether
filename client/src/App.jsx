import {
  useCallback,
  useEffect,
  useState
} from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';

import Header from './components/Header';
import Footer from './components/Footer';
import Toast from './components/Toast';

import HomePage from './pages/HomePage';
import ExplorePage from './pages/ExplorePage';
import PlaceDetailRoute from './pages/PlaceDetailRoute';
import FavoritesPage from './pages/FavoritesPage';
import DateIdeasPage from './pages/DateIdeasPage';
import LoginPage from './pages/LoginPage';
import ProfilePage from './pages/ProfilePage';
import ApiStatusPage from './pages/ApiStatusPage';
import PrototypePage from './pages/PrototypePage';

import useFavorites from './hooks/useFavorites';
import useAuth from './hooks/useAuth';

import { saveDateIdea } from './services/api';

function getRoute() {
  return window.location.hash.replace(/^#/, '') || 'home';
}

export default function App() {
  const [route, setRoute] = useState(getRoute);
  const [toast, setToast] = useState('');
  const [pendingFilters, setPendingFilters] = useState({});
  const reduceMotion = useReducedMotion();

  const {
    user,
    loading: authLoading,
    login,
    loginWithGoogle,
    logout,
    updateUser
  } = useAuth();

  const {
    favorites,
    favoritePlaces,
    loading: favoritesLoading,
    refreshFavorites,
    toggleFavorite,
    isFavorite
  } = useFavorites(user);

  const notify = useCallback((message) => {
    setToast(message);
  }, []);

  // Listen to URL hash changes
  useEffect(() => {
    const handleRouteChange = () => {
      setRoute(getRoute());
      window.scrollTo(0, 0);
    };

    window.addEventListener('hashchange', handleRouteChange);

    return () => {
      window.removeEventListener('hashchange', handleRouteChange);
    };
  }, []);

  if (authLoading) {
    return <div className="wrap page center" role="status">Đang kiểm tra phiên đăng nhập…</div>;
  }

  // Search from Home page
  const goSearch = (filters) => {
    setPendingFilters({
      q: filters.q || '',
      city: filters.city || '',
      cats: filters.cat ? [filters.cat] : [],
      price: '',
      rating: 0,
      sort: 'popular'
    });

    window.location.hash = 'explore';
  };

  // Khách không có favorite: mời đăng nhập thay vì lưu tạm trong trình duyệt.
  const askToLogIn = () => {
    notify('Đăng nhập để lưu mục yêu thích');
    window.location.hash = 'login';
  };

  const handleToggleFavorite = async (place) => {
    if (!user) {
      askToLogIn();
      return;
    }

    const placeId = typeof place === 'object' ? place?.id : place;
    const wasFavorite = isFavorite(placeId);

    try {
      await toggleFavorite(place);
      notify(wasFavorite ? 'Đã xóa khỏi mục yêu thích' : 'Đã lưu vào mục yêu thích');
    } catch (error) {
      notify(error?.message || 'Không thể cập nhật mục yêu thích');
    }
  };

  const savePlan = async (idea) => {
    if (!user) {
      askToLogIn();
      return;
    }

    try {
      await saveDateIdea(typeof idea === 'object' ? idea?.id : idea);
      if (typeof refreshFavorites === 'function') {
        await refreshFavorites();
      }
      notify('Đã lưu kế hoạch vào mục yêu thích');
    } catch (error) {
      notify(error?.message || 'Không thể lưu kế hoạch');
    }
  };

  // Check whether the current route is a place detail
  const detailMatch = route.match(/^place-(\d+)$/);

  const activeRoute = detailMatch ? 'explore' : route;

  let page;

  if (detailMatch) {
    page = (
      <PlaceDetailRoute
        key={detailMatch[1]}
        id={detailMatch[1]}
        isFavorite={isFavorite}
        onToggleFavorite={handleToggleFavorite}
        user={user}
        notify={notify}
      />
    );
  } else {
    switch (route) {
      case 'explore':
        page = (
          <ExplorePage
            key={JSON.stringify(pendingFilters)}
            initialFilters={pendingFilters}
            favorites={favorites}
            isFavorite={isFavorite}
            onToggleFavorite={handleToggleFavorite}
          />
        );
        break;

      case 'ideas':
        page = (
          <DateIdeasPage onSavePlan={savePlan} />
        );
        break;

      case 'favorites':
        page = (
          <FavoritesPage
            user={user}
            loading={favoritesLoading}
            favoritePlaces={favoritePlaces}
            favorites={favorites}
            isFavorite={isFavorite}
            onToggleFavorite={handleToggleFavorite}
          />
        );
        break;

      case 'login':
        page = (
          <LoginPage
            register={false}
            onLogin={login}
            onGoogleLogin={loginWithGoogle}
            notify={notify}
          />
        );
        break;

      case 'register':
        page = (
          <LoginPage
            register
            onLogin={login}
            onGoogleLogin={loginWithGoogle}
            notify={notify}
          />
        );
        break;

      case 'profile':
        page = user ? (
          <ProfilePage
            user={user}
            onUpdate={updateUser}
            onLogout={async () => {
              await logout();
              window.location.hash = 'login';
              notify('Đã đăng xuất');
            }}
            favoritePlaces={favoritePlaces}
            favorites={favorites}
            isFavorite={isFavorite}
            onToggleFavorite={handleToggleFavorite}
            notify={notify}
          />
        ) : (
          <LoginPage
            register={false}
            onLogin={login}
            onGoogleLogin={loginWithGoogle}
            notify={notify}
          />
        );
        break;

      case 'api-status':
        page = <ApiStatusPage />;
        break;

      case 'prototype':
        page = <PrototypePage />;
        break;

      default:
        page = (
          <HomePage
            favorites={favorites}
            isFavorite={isFavorite}
            onToggleFavorite={handleToggleFavorite}
            onSearch={goSearch}
          />
        );
    }
  }

  return (
    <>
      <Header
        user={user}
        favoriteCount={favorites.length}
        activeRoute={activeRoute}
      />

      <AnimatePresence mode="wait" initial={false}>
        <motion.main
          key={route}
          initial={reduceMotion ? false : { opacity: 0, y: 10, filter: 'blur(3px)' }}
          animate={reduceMotion ? undefined : { opacity: 1, y: 0, filter: 'blur(0px)' }}
          exit={reduceMotion ? undefined : { opacity: 0, y: -6, filter: 'blur(2px)' }}
          transition={{ duration: 0.32, ease: [0.22, 1, 0.36, 1] }}
        >
          {page}
        </motion.main>
      </AnimatePresence>

      <Footer />

      <Toast
        message={toast}
        onClose={() => setToast('')}
      />
    </>
  );
}
