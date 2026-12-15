import { useCallback, useEffect, useState } from 'react';
import { request } from '../services/api';

export default function useAdminData(path, params, onExpired) {
  const [res, setRes] = useState(null);
  const [error, setError] = useState('');
  const key = JSON.stringify(params);

  const reload = useCallback(() => {
    request(path, { params: JSON.parse(key) }).then(
      (json) => { setRes(json); setError(''); },
      (err) => (err.status === 401 || err.status === 403 ? onExpired(err.message) : setError(err.message))
    );
  }, [path, key, onExpired]);

  useEffect(reload, [reload]);

  async function act(url, options) {
    try {
      await request(url, options);
      reload();
      return true;
    } catch (err) {
      setError(err.errors?.[0]?.message || err.message);
      return false;
    }
  }
  return { res, error, act };
}
