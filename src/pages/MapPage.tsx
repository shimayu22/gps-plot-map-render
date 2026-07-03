import { useCallback, useEffect, useState } from "react";
import { useLocation, useNavigate, useSearchParams } from "react-router-dom";
import type { RouteSummary, RoutesGeoJsonCollection } from "@shared/types";
import RouteMap from "../components/RouteMap";
import { fetchRouteSummaries, fetchRoutesGeoJson } from "../lib/api";

const emptyCollection: RoutesGeoJsonCollection = {
  type: "FeatureCollection",
  features: [],
};

export default function MapPage() {
  const location = useLocation();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const routeFromUrl = searchParams.get("route");

  const [routes, setRoutes] = useState<RouteSummary[]>([]);
  const [geojson, setGeojson] = useState<RoutesGeoJsonCollection>(emptyCollection);
  const [selectedRouteId, setSelectedRouteId] = useState<string | null>(routeFromUrl);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [copyMessage, setCopyMessage] = useState<string | null>(null);

  const selectedRoute = routes.find((route) => route.id === selectedRouteId) ?? null;

  const loadRoutes = useCallback(async () => {
    setLoading(true);
    setError(null);

    try {
      const [routeSummaries, collection] = await Promise.all([
        fetchRouteSummaries(),
        fetchRoutesGeoJson(),
      ]);
      setRoutes(routeSummaries);
      setGeojson(collection);

      const urlRouteId = new URLSearchParams(window.location.search).get("route");
      if (urlRouteId && routeSummaries.some((route) => route.id === urlRouteId)) {
        setSelectedRouteId(urlRouteId);
      } else {
        setSelectedRouteId(null);
        if (urlRouteId) {
          navigate("/", { replace: true });
        }
      }
    } catch (loadError) {
      setError(loadError instanceof Error ? loadError.message : "読み込みに失敗しました");
    } finally {
      setLoading(false);
    }
  }, [navigate]);

  useEffect(() => {
    if (location.pathname !== "/") {
      return;
    }
    void loadRoutes();
  }, [location.pathname, loadRoutes]);

  function selectRoute(routeId: string | null) {
    setSelectedRouteId(routeId);
    setCopyMessage(null);
    if (routeId) {
      navigate(`/?route=${routeId}`, { replace: true });
    } else {
      navigate("/", { replace: true });
    }
  }

  async function copyShareLink() {
    if (!selectedRouteId) {
      return;
    }

    const shareUrl = `${window.location.origin}/?route=${selectedRouteId}`;
    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopyMessage("リンクをコピーしました");
    } catch {
      setCopyMessage("コピーに失敗しました");
    }
  }

  return (
    <section className="map-layout">
      <aside className="route-panel">
        <div className="route-panel-header">
          <h2>ルート一覧</h2>
          <button type="button" onClick={() => selectRoute(null)}>
            すべて表示
          </button>
        </div>
        {selectedRoute && (
          <div className="share-panel">
            <p className="share-panel-title">{selectedRoute.title}</p>
            <button type="button" className="share-button" onClick={() => void copyShareLink()}>
              共有リンクをコピー
            </button>
            {copyMessage && <p className="share-message">{copyMessage}</p>}
          </div>
        )}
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
                onClick={() => selectRoute(route.id)}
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
        {loading ? (
          <p className="map-placeholder">地図を読み込み中…</p>
        ) : error ? (
          <p className="map-placeholder error-text">{error}</p>
        ) : (
          <RouteMap routes={routes} geojson={geojson} selectedRouteId={selectedRouteId} />
        )}
      </div>
    </section>
  );
}
