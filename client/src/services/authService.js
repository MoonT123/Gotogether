
import {
  readStorage,
  writeStorage
} from './storageService';

const EMAIL = /^\S+@\S+\.\S+$/;

export const isValidEmail = (value) => {
  return EMAIL.test(value);
};

export function getCurrentUser() {
  return readStorage('user', null);
}

export function saveUser(user) {
  writeStorage('user', user);
  writeStorage('profile', user);
}

export function clearUser() {
  writeStorage(
    'profile',
    getCurrentUser()
  );

  writeStorage('user', null);
}

export function authenticateDemo({ name, email }) {
  const previous = readStorage('profile', null);

  const userData = name
    ? { name, email }
    : {
        ...(previous?.email === email
          ? previous
          : {
              name: email.split('@')[0],
              email
            })
      };

  saveUser(userData);

  return userData;
}
