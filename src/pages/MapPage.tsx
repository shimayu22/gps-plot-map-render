import { useEffect, useState } from "react";
import type { RouteSummary, RoutesGeoJsonCollection } from "@shared/types";
import RouteMap from "../components/RouteMap";
import { fetchRouteSummaries, fetchRoutesGeoJson } from "../lib/api";

export default function MapPage() {
  const [routes, setRoutes] = useState<RouteSummary[]>([]);
  const [geojson, setGeojson] = useState<RoutesGeoJsonCollection>({
    type: "FeatureCollection",
    features: [],
  });
  const [selectedRouteId, setSelectedRouteId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;

    async function load() {
      try {
        const [routeSummaries, collection] = await Promise.all([
          fetchRouteSummaries(),
          fetchRoutesGeoJson(),
        ]);
        if (!cancelled) {
          setRoutes(routeSummaries);
          setGeojson(collection);
        }
      } catch (loadError) {
        if (!cancelled) {
          setError(loadError instanceof Error ? loadError.message : "読み込みに失敗しました");
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    }

    void load();
    return () => {
      cancelled = true;
    };
  }, []);

  return (
    <section className="map-layout">
      <aside className="route-panel">
        <div className="route-panel-header">
          <h2>ルート一覧</h2>
          <button type="button" onClick={() => setSelectedRouteId(null)}>
            すべて表示
          </button>
        </div>
        {loading && <p>読み込み中…</p>}
        {error && <p className="error-text">{error}</p>}
        {!loading && !error && routes.length === 0 && (
          <p className="muted-text">登録済みルートはありません。</p>
        )}
        <ul className="route-list">
          {routes.map((route) => (
            <li key={route.id}>
              <button
                type="button"
                className={selectedRouteId === route.id ? "route-item active" : "route-item"}
                onClick={() => setSelectedRouteId(route.id)}
              >
                <span className="route-date">{route.date}</span>
                <span className="route-title">{route.title}</span>
              </button>
              {route.url && (
                <a href={route.url} target="_blank" rel="noreferrer">
                  関連記事
                </a>
              )}
            </li>
          ))}
        </ul>
      </aside>
      <div className="map-panel">
        <RouteMap routes={routes} geojson={geojson} selectedRouteId={selectedRouteId} />
      </div>
    </section>
  );
}
