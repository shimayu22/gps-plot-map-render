import { useCallback, useEffect, useMemo, useState } from "react";
import { useLocation, useNavigate, useSearchParams } from "react-router-dom";
import type { RouteSummary, RoutesGeoJsonCollection } from "@shared/types";
import RouteMap from "../components/RouteMap";
import { fetchRouteSummaries, fetchRoutesGeoJson } from "../lib/api";
import { colorForRoute } from "../lib/map";
import { groupRoutesByYear } from "../lib/routes";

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
  const [hoveredRouteId, setHoveredRouteId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [copyMessage, setCopyMessage] = useState<string | null>(null);

  const routeIndexById = useMemo(
    () => new Map(routes.map((route, index) => [route.id, index])),
    [routes],
  );
  const routeGroups = useMemo(() => groupRoutesByYear(routes), [routes]);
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
          <button type="button" className="ghost-button" onClick={() => selectRoute(null)}>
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

        <div className="route-list-scroll">
          {loading && <p className="panel-status">読み込み中…</p>}
          {error && <p className="error-text panel-status">{error}</p>}
          {!loading && !error && routes.length === 0 && (
            <p className="muted-text panel-status">登録済みルートはありません。</p>
          )}

          {!loading && !error && routes.length > 0 && (
            <div className="route-groups">
              {routeGroups.map((group) => (
                <section key={group.year} className="route-year-group">
                  <h3 className="route-year-heading">{group.year}年</h3>
                  <ul className="route-list">
                    {group.routes.map((route) => {
                      const index = routeIndexById.get(route.id) ?? 0;
                      const isActive = selectedRouteId === route.id;
                      const isHovered = hoveredRouteId === route.id;

                      return (
                        <li key={route.id}>
                          <button
                            type="button"
                            className={[
                              "route-item",
                              isActive ? "active" : "",
                              isHovered ? "hovered" : "",
                            ]
                              .filter(Boolean)
                              .join(" ")}
                            onClick={() => selectRoute(route.id)}
                            onMouseEnter={() => setHoveredRouteId(route.id)}
                            onMouseLeave={() => setHoveredRouteId(null)}
                            onFocus={() => setHoveredRouteId(route.id)}
                            onBlur={() => setHoveredRouteId(null)}
                          >
                            <span
                              className="route-color-dot"
                              style={{ backgroundColor: colorForRoute(index) }}
                              aria-hidden="true"
                            />
                            <span className="route-item-body">
                              <span className="route-date">{route.date}</span>
                              <span className="route-title">{route.title}</span>
                            </span>
                          </button>
                          {route.url && (
                            <a
                              className="route-related-link"
                              href={route.url}
                              target="_blank"
                              rel="noreferrer"
                            >
                              関連記事
                            </a>
                          )}
                        </li>
                      );
                    })}
                  </ul>
                </section>
              ))}
            </div>
          )}
        </div>
      </aside>

      <div className="map-panel">
        {loading ? (
          <p className="map-placeholder">地図を読み込み中…</p>
        ) : error ? (
          <p className="map-placeholder error-text">{error}</p>
        ) : (
          <RouteMap
            routes={routes}
            geojson={geojson}
            selectedRouteId={selectedRouteId}
            hoveredRouteId={hoveredRouteId}
          />
        )}
      </div>
    </section>
  );
}
