import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import type { RouteSummary, RoutesGeoJsonCollection } from "@shared/types";
import { formatRouteDistanceLabel } from "@shared/distance";
import RouteMap from "../components/RouteMap";
import { fetchRouteSummaries, fetchRoutesGeoJson, toErrorMessage } from "../lib/api";
import { colorForRoute } from "../lib/map";
import { groupRoutesByYear, routeIndexById } from "../lib/routes";

const ARTICLE_ICON_SRC = "/BLOGICON.png";
const ROUTE_TOGGLE_ICON_SRC = "/route.png";
const MOBILE_DRAWER_MQL = "(max-width: 900px)";

const emptyCollection: RoutesGeoJsonCollection = {
  type: "FeatureCollection",
  features: [],
};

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

export default function MapPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const urlRouteId = searchParams.get("route");
  const loadGeneration = useRef(0);

  const [routes, setRoutes] = useState<RouteSummary[]>([]);
  const [geojson, setGeojson] = useState<RoutesGeoJsonCollection>(emptyCollection);
  const [hoveredRouteId, setHoveredRouteId] = useState<string | null>(null);
  const [routeDrawerOpen, setRouteDrawerOpen] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const isMobileLayout = useMobileLayout();

  const selectedRouteId =
    urlRouteId && routes.some((route) => route.id === urlRouteId) ? urlRouteId : null;
  const routeIndexes = useMemo(() => routeIndexById(routes), [routes]);
  const routeGroups = useMemo(() => groupRoutesByYear(routes), [routes]);

  const loadRoutes = useCallback(async () => {
    const generation = ++loadGeneration.current;
    setLoading(true);
    setError(null);

    try {
      const [routeSummaries, collection] = await Promise.all([
        fetchRouteSummaries(),
        fetchRoutesGeoJson(),
      ]);
      if (generation !== loadGeneration.current) {
        return;
      }

      setRoutes(routeSummaries);
      setGeojson(collection);
    } catch (loadError) {
      if (generation !== loadGeneration.current) {
        return;
      }
      setError(toErrorMessage(loadError, "読み込みに失敗しました"));
    } finally {
      if (generation === loadGeneration.current) {
        setLoading(false);
      }
    }
  }, []);

  useEffect(() => {
    void loadRoutes();
  }, [loadRoutes]);

  useEffect(() => {
    if (loading || !urlRouteId || routes.length === 0) {
      return;
    }
    if (!routes.some((route) => route.id === urlRouteId)) {
      navigate("/", { replace: true });
    }
  }, [loading, navigate, routes, urlRouteId]);

  useEffect(() => {
    document.body.classList.toggle("route-drawer-open", routeDrawerOpen && isMobileLayout);

    if (!routeDrawerOpen) {
      return;
    }

    function onKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setRouteDrawerOpen(false);
      }
    }

    window.addEventListener("keydown", onKeyDown);
    return () => {
      window.removeEventListener("keydown", onKeyDown);
      document.body.classList.remove("route-drawer-open");
    };
  }, [isMobileLayout, routeDrawerOpen]);

  function selectRoute(routeId: string | null) {
    setRouteDrawerOpen(false);
    navigate(routeId ? `/?route=${routeId}` : "/", { replace: true });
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
        className={`route-panel${routeDrawerOpen ? " route-panel--open" : ""}`}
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
              {routeGroups.map((group) => {
                const yearTotalLabel = formatRouteDistanceLabel(group.totalDistanceMeters);

                return (
                <section key={group.year} className="route-year-group">
                  <div className="route-year-header">
                    <h3 className="route-year-heading">{group.year}年</h3>
                    {yearTotalLabel && (
                      <span className="route-year-total">{yearTotalLabel}</span>
                    )}
                  </div>
                  <ul className="route-list">
                    {group.routes.map((route) => {
                      const index = routeIndexes.get(route.id) ?? 0;
                      const isActive = selectedRouteId === route.id;
                      const isHovered = hoveredRouteId === route.id;
                      const distanceLabel = formatRouteDistanceLabel(route.distanceMeters);

                      return (
                        <li key={route.id}>
                          <div
                            className={`route-item-card${isActive ? " active" : ""}${isHovered ? " hovered" : ""}`}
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
                                {distanceLabel && (
                                  <span className="route-distance">{distanceLabel}</span>
                                )}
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
                );
              })}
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
            baseMapSwitchable={!isMobileLayout}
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
