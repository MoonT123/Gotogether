import { useEffect, useRef, useState } from 'react';

import { getRoute } from '../services/api';
import { askPosition, hasPosition, lineBounds, routeSummary, stepDistance } from '../services/directions';
import { MapPinOff } from 'lucide-react';
import '../styles/place-map.css';

// Tilemap key công khai theo thiết kế (nằm trong URL của bản đồ). Services key thì chỉ backend giữ.
const TILEMAP_KEY = import.meta.env.VITE_VIETMAP_TILEMAP_KEY;
const STYLE_URL = `https://maps.vietmap.vn/maps/styles/tm/style.json?apikey=${TILEMAP_KEY}`;
const ROUTE_ID = 'route';

/** Vẽ tuyến đường. Gọi lại thì tuyến cũ được thay bằng tuyến mới. */
function drawRoute(map, line) {
  const data = { type: 'Feature', properties: {}, geometry: line };
  const source = map.getSource(ROUTE_ID);
  if (source) {
    source.setData(data);
  } else {
    map.addSource(ROUTE_ID, { type: 'geojson', data });
    map.addLayer({
      id: ROUTE_ID,
      type: 'line',
      source: ROUTE_ID,
      layout: { 'line-join': 'round', 'line-cap': 'round' },
      paint: { 'line-color': '#c65332', 'line-width': 5 }
    });
  }
  map.fitBounds(lineBounds(line), { padding: 40 });
}

export default function PlaceMap({ place }) {
  const located = hasPosition(place);
  const box = useRef(null);
  const mapRef = useRef(null);
  const alive = useRef(false);

  // 'loading' → 'ready', hoặc 'off' khi thiếu key / bản đồ không tải được.
  const [mapState, setMapState] = useState(located && TILEMAP_KEY ? 'loading' : 'off');
  const [route, setRoute] = useState(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    alive.current = true;
    return () => {
      alive.current = false;
    };
  }, []);

  useEffect(() => {
    if (!located || !TILEMAP_KEY) return undefined;
    let cancelled = false;
    let map;

    // import() tải SDK (hơn 200 KB gzip) chỉ khi mở trang của quán có toạ độ.
    Promise.all([
      import('@vietmap/vietmap-gl-js/dist/vietmap-gl'),
      import('@vietmap/vietmap-gl-js/dist/vietmap-gl.css')
    ])
      .then(([sdk]) => {
        if (cancelled) return;
        const vietmapgl = sdk.default ?? sdk;
        const center = [place.lng, place.lat]; // SDK dùng [lng, lat], ngược với API của mình
        map = new vietmapgl.Map({ container: box.current, style: STYLE_URL, center, zoom: 15 });
        map.addControl(new vietmapgl.NavigationControl({ showCompass: false }));
        new vietmapgl.Marker({ color: '#c65332' }).setLngLat(center).addTo(map);

        let loaded = false;
        map.on('load', () => {
          loaded = true;
          mapRef.current = map;
          if (!cancelled) setMapState('ready');
        });
        // Sau khi đã tải xong, lỗi của một ô bản đồ lẻ không làm hỏng cả bản đồ.
        map.on('error', () => {
          if (!loaded && !cancelled) setMapState('off');
        });
      })
      .catch(() => {
        if (!cancelled) setMapState('off');
      });

    return () => {
      cancelled = true;
      mapRef.current = null;
      map?.remove();
    };
  }, [located, place.lat, place.lng]);

  // Vẽ khi có cả bản đồ lẫn tuyến đường, dù cái nào xong trước.
  useEffect(() => {
    if (mapState === 'ready' && route && mapRef.current) drawRoute(mapRef.current, route.line);
  }, [mapState, route]);

  async function showDirections() {
    setBusy(true);
    setError('');
    try {
      const from = await askPosition();
      const { data } = await getRoute(place.id, from);
      if (alive.current) setRoute(data);
    } catch (err) {
      if (alive.current) setError(err.message);
    } finally {
      if (alive.current) setBusy(false);
    }
  }

  return (
    <section className="card panel">
      <h3>Vị trí</h3>

      {mapState === 'off' ? (
        <div className="map-off">
          <MapPinOff size={28} strokeWidth={1.5} aria-hidden="true" />
          <span>Bản đồ chưa sẵn sàng</span>
        </div>
      ) : (
        <div ref={box} className="place-map" aria-label={`Bản đồ vị trí ${place.name}`} />
      )}

      {!located && <p className="muted">Chưa có vị trí chính xác của địa điểm này.</p>}
      {located && mapState === 'off' && (
        <p className="muted">Bản đồ trực tuyến hiện không khả dụng. Bạn vẫn có thể chỉ đường bằng Google Maps.</p>
      )}

      {located && (
        <button type="button" className="btn" onClick={showDirections} disabled={busy}>
          {busy ? 'Đang tìm đường…' : 'Chỉ đường bằng xe máy'}
        </button>
      )}

      <div role="status">
        {error && (
          <p className="err">
            {error.replace(/\.?$/, '.')} Bạn cũng có thể mở bằng Google Maps.
          </p>
        )}
        {route && !error && <b>{routeSummary(route)}</b>}
      </div>

      {route && !error && route.steps.length > 0 && (
        <details className="route-steps">
          <summary>Chỉ đường từng chặng</summary>
          <ol>
            {route.steps.map((step, index) => (
              <li key={index}>
                {step.text} <span className="muted">{stepDistance(step.distanceM)}</span>
              </li>
            ))}
          </ol>
        </details>
      )}
    </section>
  );
}
