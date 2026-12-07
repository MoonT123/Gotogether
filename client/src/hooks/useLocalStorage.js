
import { useEffect, useState } from 'react';

export default function useLocalStorage(key, initialValue) {
  const [value, setValue] = useState(() => {
    try {
      const saved = localStorage.getItem(`gt_${key}`);

      return saved
        ? JSON.parse(saved)
        : initialValue;
    } catch {
      return initialValue;
    }
  });

  useEffect(() => {
    try {
      localStorage.setItem(
        `gt_${key}`,
        JSON.stringify(value)
      );
    } catch (error) {
      console.warn('Local storage unavailable', error);
    }
  }, [key, value]);

  return [value, setValue];
}
