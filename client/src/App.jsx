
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
import DetailPage from './pages/DetailPage';
import FavoritesPage from './pages/FavoritesPage';
import DateIdeasPage from './pages/DateIdeasPage';
import LoginPage from './pages/LoginPage';
import ProfilePage from './pages/ProfilePage';
import ApiStatusPage from './pages/ApiStatusPage';
import PrototypePage from './pages/PrototypePage';

import useFavorites from './hooks/useFavorites';
import useAuth from './hooks/useAuth';
import useLocalStorage from './hooks/useLocalStorage';

import { getPlaceById } from './services/placesService';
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
    login,
    logout,
    updateUser
  } = useAuth();

  const [reviews, setReviews] = useLocalStorage('reviews', {});

  const notify = useCallback((message) => {
    setToast(message);
  }, []);

  const promptLoginForFavorites = useCallback(() => {
    notify('Log in to save favorites');
    window.location.hash = 'login';
  }, [notify]);

  const handleToggleFavorite = useCallback((placeId) => {
    if (!user && !isFavorite(placeId)) {
      promptLoginForFavorites();
      return;
    }

    toggleFavorite(placeId);
  }, [user, isFavorite, promptLoginForFavorites, toggleFavorite]);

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
  const savePlan = (stops) => {
    if (!user) {
      promptLoginForFavorites();
      return;
    }

    setFavorites((current) => [
      ...new Set([
        ...current,
        ...stops.map(([, id]) => id)
      ])
    ]);

    notify('Plan saved to Favorites');
  };

  // Check whether the current route is a place detail
  const detailMatch = route.match(/^place-(\d+)$/);

  const place = detailMatch
    ? getPlaceById(detailMatch[1])
    : null;

  const activeRoute = place ? 'explore' : route;

  let page;

  if (place) {
    page = (
      <DetailPage
        place={place}
        isFavorite={isFavorite(place.id)}
        onToggleFavorite={handleToggleFavorite}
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
            notify={notify}
          />
        );
        break;

      case 'register':
        page = (
          <LoginPage
            register
            onLogin={login}
            notify={notify}
          />
        );
        break;

      case 'profile':
        page = user ? (
          <ProfilePage
            user={user}
            onUpdate={updateUser}
            onLogout={() => {
              logout();
              window.location.hash = 'login';
              notify('Logged out');
            }}
            favorites={favorites}
            isFavorite={isFavorite}
            onToggleFavorite={handleToggleFavorite}
            notify={notify}
          />
        ) : (
          <LoginPage
            register={false}
            onLogin={login}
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
