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
import useLocalStorage from './hooks/useLocalStorage';

import { setFavorites as persistFavorites } from './services/favoritesService';

function getRoute() {
  return window.location.hash.replace(/^#/, '') || 'home';
}

export default function App() {
  const [route, setRoute] = useState(getRoute);
  const [toast, setToast] = useState('');
  const [pendingFilters, setPendingFilters] = useState({});
  const reduceMotion = useReducedMotion();

  const {
    favorites,
    setFavorites,
    toggleFavorite,
    isFavorite
  } = useFavorites();

  const {
    user,
    loading: authLoading,
    login,
    loginWithGoogle,
    logout,
    updateUser
  } = useAuth();

  const [reviews, setReviews] = useLocalStorage('reviews_v2', {});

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

  // Persist favorites
  useEffect(() => {
    persistFavorites(favorites);
  }, [favorites]);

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

  // Save an entire date plan
  const savePlan = (placeIds) => {
    setFavorites((current) => [
      ...new Set([
        ...current,
        ...placeIds
      ])
    ]);

    notify('Đã lưu kế hoạch vào mục yêu thích');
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
        onToggleFavorite={toggleFavorite}
        reviews={reviews}
        setReviews={setReviews}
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
            onToggleFavorite={toggleFavorite}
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
            favorites={favorites}
            isFavorite={isFavorite}
            onToggleFavorite={toggleFavorite}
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
            favorites={favorites}
            isFavorite={isFavorite}
            onToggleFavorite={toggleFavorite}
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
            onToggleFavorite={toggleFavorite}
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