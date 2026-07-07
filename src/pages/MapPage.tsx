import { useCallback, useEffect, useMemo, useState } from "react";
import { useLocation, useNavigate, useSearchParams } from "react-router-dom";
import type { RouteSummary, RoutesGeoJsonCollection } from "@shared/types";
import RouteMap from "../components/RouteMap";
import { fetchRouteSummaries, fetchRoutesGeoJson } from "../lib/api";
import { colorForRoute } from "../lib/map";
import { groupRoutesByYear } from "../lib/routes";

const ARTICLE_ICON_SRC = "/BLOGICON.png";
const ROUTE_TOGGLE_ICON_SRC = "/route.png";
const MOBILE_DRAWER_MQL = "(max-width: 900px)";

function useMobileLayout() {
  const [isMobile, setIsMobile] = useState(
    () => typeof window !== "undefined" && window.matchMedia(MOBILE_DRAWER_MQL).matches,
  );

  useEffect(() => {
    const mql = window.matchMedia(MOBILE_DRAWER_MQL);
    function onChange() {
      setIsMobile(mql.matches);
    }

    mql.addEventListener("change", onChange);
    return () => mql.removeEventListener("change", onChange);
  }, []);

  return isMobile;
}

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
  const [routeDrawerOpen, setRouteDrawerOpen] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const isMobileLayout = useMobileLayout();

  const routeIndexById = useMemo(
    () => new Map(routes.map((route, index) => [route.id, index])),
    [routes],
  );
  const routeGroups = useMemo(() => groupRoutesByYear(routes), [routes]);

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

  useEffect(() => {
    if (!routeDrawerOpen) {
      document.body.classList.remove("route-drawer-open");
      return;
    }

    const mql = window.matchMedia(MOBILE_DRAWER_MQL);
    function syncBodyScrollLock() {
      document.body.classList.toggle("route-drawer-open", routeDrawerOpen && mql.matches);
    }

    syncBodyScrollLock();
    mql.addEventListener("change", syncBodyScrollLock);

    function onKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setRouteDrawerOpen(false);
      }
    }

    window.addEventListener("keydown", onKeyDown);
    return () => {
      mql.removeEventListener("change", syncBodyScrollLock);
      window.removeEventListener("keydown", onKeyDown);
      document.body.classList.remove("route-drawer-open");
    };
  }, [routeDrawerOpen]);

  function selectRoute(routeId: string | null) {
    setSelectedRouteId(routeId);
    setRouteDrawerOpen(false);
    if (routeId) {
      navigate(`/?route=${routeId}`, { replace: true });
    } else {
      navigate("/", { replace: true });
    }
  }

  return (
    <section className="map-layout">
      <button
        type="button"
        className="route-drawer-toggle"
        aria-label="ルート一覧を開く"
        aria-expanded={routeDrawerOpen}
        onClick={() => setRouteDrawerOpen(true)}
      >
        <img
          src={ROUTE_TOGGLE_ICON_SRC}
          alt=""
          className="route-drawer-toggle-icon"
          width={26}
          height={26}
          decoding="async"
        />
      </button>

      {routeDrawerOpen && (
        <button
          type="button"
          className="route-drawer-backdrop"
          aria-label="ルート一覧を閉じる"
          onClick={() => setRouteDrawerOpen(false)}
        />
      )}

      <aside
        className={["route-panel", routeDrawerOpen ? "route-panel--open" : ""]
          .filter(Boolean)
          .join(" ")}
        aria-hidden={isMobileLayout && !routeDrawerOpen ? true : undefined}
      >
        <div className="route-panel-header">
          <h2>ルート一覧</h2>
          <div className="route-panel-header-actions">
            <button type="button" className="ghost-button" onClick={() => selectRoute(null)}>
              すべて表示
            </button>
            <button
              type="button"
              className="route-drawer-close ghost-button"
              aria-label="ルート一覧を閉じる"
              onClick={() => setRouteDrawerOpen(false)}
            >
              <CloseIcon />
            </button>
          </div>
        </div>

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
                          <div
                            className={[
                              "route-item-card",
                              isActive ? "active" : "",
                              isHovered ? "hovered" : "",
                            ]
                              .filter(Boolean)
                              .join(" ")}
                            onMouseEnter={() => setHoveredRouteId(route.id)}
                            onMouseLeave={() => setHoveredRouteId(null)}
                          >
                            <button
                              type="button"
                              className="route-item-select"
                              onClick={() => selectRoute(route.id)}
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
                                className="route-item-article"
                                href={route.url}
                                target="_blank"
                                rel="noreferrer"
                                aria-label="関連記事を開く"
                                title="関連記事"
                              >
                                <img
                                  src={ARTICLE_ICON_SRC}
                                  alt=""
                                  className="route-item-article-icon"
                                  width={22}
                                  height={22}
                                  decoding="async"
                                />
                              </a>
                            )}
                          </div>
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

function CloseIcon() {
  return (
    <svg viewBox="0 0 16 16" aria-hidden="true" width="18" height="18">
      <path
        fill="currentColor"
        d="M3.72 3.72a.75.75 0 0 1 1.06 0L8 6.94l3.22-3.22a.75.75 0 1 1 1.06 1.06L9.06 8l3.22 3.22a.75.75 0 1 1-1.06 1.06L8 9.06l-3.22 3.22a.75.75 0 1 1-1.06-1.06L6.94 8 3.72 4.78a.75.75 0 0 1 0-1.06Z"
      />
    </svg>
  );
}
