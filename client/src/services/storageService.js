const STORAGE_PREFIX = 'gotogether_';

export function readStorage(key, fallback = null) {
  try {
    const value = localStorage.getItem(STORAGE_PREFIX + key);

    return value ? JSON.parse(value) : fallback;
  } catch (error) {
    console.error('Error reading localStorage:', error);
    return fallback;
  }
}

export function writeStorage(key, value) {
  try {
    if (value === null || value === undefined) {
      localStorage.removeItem(STORAGE_PREFIX + key);
      return;
    }

    localStorage.setItem(
      STORAGE_PREFIX + key,
      JSON.stringify(value)
    );
  } catch (error) {
    console.error('Error writing localStorage:', error);
  }
}

export function removeStorage(key) {
  localStorage.removeItem(STORAGE_PREFIX + key);
}