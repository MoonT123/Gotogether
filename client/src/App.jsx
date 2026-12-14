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

import { addFavorite, saveDateIdea } from './services/api';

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

  const promptLoginForFavorites = useCallback(() => {
    notify('Log in to save favorites');
    window.location.hash = 'login';
  }, [notify]);

  const handleToggleFavorite = useCallback(async (placeId, placeData = null) => {
    if (!user) {
      promptLoginForFavorites();
      return;
    }

    try {
      await toggleFavorite(placeId, placeData);
    } catch (err) {
      notify(err.message || 'Unable to update favorites');
    }
  }, [user, promptLoginForFavorites, toggleFavorite, notify]);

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

  // Search from Home page
  const goSearch = (filters) => {
    setPendingFilters({
      q: filters.q || '',
      city: filters.city || '',
      cats: filters.cat ? [filters.cat] : [],
      price: '',
      rating: 0,
      sort: 'popular',
      page: 1
    });

    window.location.hash = 'explore';
  };

  // Save an entire date plan
  const savePlan = async (idea) => {
    if (!user) {
      promptLoginForFavorites();
      return;
    }

    try {
      if (idea?.fromApi) {
        await saveDateIdea(idea.id);
      } else {
        const ids = (idea?.stops || [])
          .map((stop) => stop.place?.id)
          .filter(Boolean);
        await Promise.all(ids.map((id) => addFavorite(id)));
      }
      await refreshFavorites();
      notify('Plan saved to Favorites');
    } catch (err) {
      notify(err.message || 'Unable to save plan');
    }
  };

  // Check whether the current route is a place detail
  const detailMatch = route.match(/^place-(\d+)$/);
  const placeId = detailMatch ? Number(detailMatch[1]) : null;
  const activeRoute = placeId ? 'explore' : route;

  let page;

  if (placeId) {
    page = (
      <DetailPage
        placeId={placeId}
        isFavorite={isFavorite(placeId)}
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
        page = authLoading ? (
          <div className="wrap page">
            <div className="card empty">
              <p className="muted">Loading profile…</p>
            </div>
          </div>
        ) : user ? (
          <ProfilePage
            user={user}
            onUpdate={updateUser}
            onLogout={() => {
              logout();
              window.location.hash = 'login';
              notify('Logged out');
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
