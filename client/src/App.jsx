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
<<<<<<< HEAD
import DetailPage from './pages/DetailPage';
=======
import PlaceDetailRoute from './pages/PlaceDetailRoute';
>>>>>>> 7f1c4ffe817425cdbbb00106327b4d01ec2ba0b2
import FavoritesPage from './pages/FavoritesPage';
import DateIdeasPage from './pages/DateIdeasPage';
import LoginPage from './pages/LoginPage';
import ProfilePage from './pages/ProfilePage';
import ApiStatusPage from './pages/ApiStatusPage';
import PrototypePage from './pages/PrototypePage';

import useFavorites from './hooks/useFavorites';
import useAuth from './hooks/useAuth';
<<<<<<< HEAD

import { addFavorite, saveDateIdea } from './services/api';
=======
import useLocalStorage from './hooks/useLocalStorage';

import { setFavorites as persistFavorites } from './services/favoritesService';
>>>>>>> 7f1c4ffe817425cdbbb00106327b4d01ec2ba0b2

function getRoute() {
  return window.location.hash.replace(/^#/, '') || 'home';
}

export default function App() {
  const [route, setRoute] = useState(getRoute);
  const [toast, setToast] = useState('');
  const [pendingFilters, setPendingFilters] = useState({});
  const reduceMotion = useReducedMotion();

  const {
<<<<<<< HEAD
    user,
    loading: authLoading,
=======
    favorites,
    setFavorites,
    toggleFavorite,
    isFavorite
  } = useFavorites();

  const {
    user,
>>>>>>> 7f1c4ffe817425cdbbb00106327b4d01ec2ba0b2
    login,
    logout,
    updateUser
  } = useAuth();

<<<<<<< HEAD
  const {
    favorites,
    favoritePlaces,
    loading: favoritesLoading,
    refreshFavorites,
    toggleFavorite,
    isFavorite
  } = useFavorites(user);
=======
  const [reviews, setReviews] = useLocalStorage('reviews_v2', {});
>>>>>>> 7f1c4ffe817425cdbbb00106327b4d01ec2ba0b2

  const notify = useCallback((message) => {
    setToast(message);
  }, []);

<<<<<<< HEAD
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

=======
>>>>>>> 7f1c4ffe817425cdbbb00106327b4d01ec2ba0b2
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

<<<<<<< HEAD
=======
  // Persist favorites
  useEffect(() => {
    persistFavorites(favorites);
  }, [favorites]);

>>>>>>> 7f1c4ffe817425cdbbb00106327b4d01ec2ba0b2
  // Search from Home page
  const goSearch = (filters) => {
    setPendingFilters({
      q: filters.q || '',
      city: filters.city || '',
      cats: filters.cat ? [filters.cat] : [],
      price: '',
      rating: 0,
<<<<<<< HEAD
      sort: 'popular',
      page: 1
=======
      sort: 'popular'
>>>>>>> 7f1c4ffe817425cdbbb00106327b4d01ec2ba0b2
    });

    window.location.hash = 'explore';
  };

  // Save an entire date plan
<<<<<<< HEAD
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
=======
  const savePlan = (placeIds) => {
    setFavorites((current) => [
      ...new Set([
        ...current,
        ...placeIds
      ])
    ]);

    notify('Plan saved to Favorites');
>>>>>>> 7f1c4ffe817425cdbbb00106327b4d01ec2ba0b2
  };

  // Check whether the current route is a place detail
  const detailMatch = route.match(/^place-(\d+)$/);
<<<<<<< HEAD
  const placeId = detailMatch ? Number(detailMatch[1]) : null;
  const activeRoute = placeId ? 'explore' : route;

  let page;

  if (placeId) {
    page = (
      <DetailPage
        placeId={placeId}
        isFavorite={isFavorite(placeId)}
        onToggleFavorite={handleToggleFavorite}
=======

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
>>>>>>> 7f1c4ffe817425cdbbb00106327b4d01ec2ba0b2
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
<<<<<<< HEAD
            onToggleFavorite={handleToggleFavorite}
=======
            onToggleFavorite={toggleFavorite}
>>>>>>> 7f1c4ffe817425cdbbb00106327b4d01ec2ba0b2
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
<<<<<<< HEAD
            user={user}
            loading={favoritesLoading}
            favoritePlaces={favoritePlaces}
            favorites={favorites}
            isFavorite={isFavorite}
            onToggleFavorite={handleToggleFavorite}
=======
            favorites={favorites}
            isFavorite={isFavorite}
            onToggleFavorite={toggleFavorite}
>>>>>>> 7f1c4ffe817425cdbbb00106327b4d01ec2ba0b2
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
<<<<<<< HEAD
        page = authLoading ? (
          <div className="wrap page">
            <div className="card empty">
              <p className="muted">Loading profile…</p>
            </div>
          </div>
        ) : user ? (
=======
        page = user ? (
>>>>>>> 7f1c4ffe817425cdbbb00106327b4d01ec2ba0b2
          <ProfilePage
            user={user}
            onUpdate={updateUser}
            onLogout={() => {
              logout();
              window.location.hash = 'login';
              notify('Logged out');
            }}
<<<<<<< HEAD
            favoritePlaces={favoritePlaces}
            favorites={favorites}
            isFavorite={isFavorite}
            onToggleFavorite={handleToggleFavorite}
=======
            favorites={favorites}
            isFavorite={isFavorite}
            onToggleFavorite={toggleFavorite}
>>>>>>> 7f1c4ffe817425cdbbb00106327b4d01ec2ba0b2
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
<<<<<<< HEAD
            onToggleFavorite={handleToggleFavorite}
=======
            onToggleFavorite={toggleFavorite}
>>>>>>> 7f1c4ffe817425cdbbb00106327b4d01ec2ba0b2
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
