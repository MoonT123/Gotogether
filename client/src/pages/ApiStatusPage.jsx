import { useEffect, useState } from 'react';
import { getApiHealth, getCategories, getCities, getPlaces } from '../services/api';

export default function ApiStatusPage() {
  const [status, setStatus] = useState({
    loading: true,
    ok: false,
    message: '',
    totalPlaces: 0,
    categories: [],
    cities: []
  });

  useEffect(() => {
    let cancelled = false;
    Promise.all([
      getApiHealth(),
      getPlaces({ page: 1, limit: 1 }),
      getCategories(),
      getCities()
    ])
      .then(([health, places, cats, cities]) => {
        if (!cancelled) {
          setStatus({
            loading: false,
            ok: Boolean(health?.success),
            message: health?.message || 'Connected',
            totalPlaces: places?.meta?.total ?? 0,
            categories: cats?.data || [],
            cities: cities?.data || []
          });
        }
      })
      .catch((err) => {
        if (!cancelled) {
          setStatus((s) => ({
            ...s,
            loading: false,
            ok: false,
            message: err.message || 'Backend unreachable'
          }));
        }
      });

    return () => {
      cancelled = true;
    };
  }, []);

  return (
    <div className="wrap page">

      <h1>API Status</h1>

      <section className="card panel">

        <h2>{status.loading ? 'Checking backend…' : status.ok ? 'Live Catalogue Connected' : 'Connection Error'}</h2>

        <p>
          {status.loading
            ? 'Contacting the GoTogether Express API…'
            : status.ok
            ? `${status.message} — serving ${status.totalPlaces.toLocaleString()} places imported from ml/data/processed.`
            : status.message}
        </p>

        {!status.loading && status.ok && (
          <dl>
            <div>
              <dt>Categories</dt>
              <dd>
                {status.categories.map((c) => `${c.name} (${c.placeCount.toLocaleString()})`).join(' · ') || 'None'}
              </dd>
            </div>
            <div>
              <dt>Cities</dt>
              <dd>
                {status.cities.map((c) => `${c.name} (${c.placeCount.toLocaleString()})`).join(' · ') || 'None'}
              </dd>
            </div>
          </dl>
        )}

        <span className="tag">
          {status.loading ? 'Checking…' : status.ok ? 'API Online' : 'API Offline'}
        </span>

      </section>

    </div>
  );
}
