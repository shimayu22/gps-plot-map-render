import { useEffect, useMemo } from "react";
import { MapContainer, Polyline, TileLayer, useMap } from "react-leaflet";
import type { RouteSummary, RoutesGeoJsonCollection } from "@shared/types";
import { colorForRoute, lineBounds, mergeBounds } from "../lib/map";
import { routeIndexById } from "../lib/routes";
import "leaflet/dist/leaflet.css";

type RouteMapProps = {
  routes: RouteSummary[];
  geojson: RoutesGeoJsonCollection;
  selectedRouteId: string | null;
  hoveredRouteId?: string | null;
};

function FitBounds({
  bounds,
}: {
  bounds: [[number, number], [number, number]] | null;
}) {
  const map = useMap();

  useEffect(() => {
    if (!bounds) {
      return;
    }
    map.fitBounds(bounds, { padding: [24, 24] });
  }, [bounds, map]);

  return null;
}

export default function RouteMap({
  routes,
  geojson,
  selectedRouteId,
  hoveredRouteId = null,
}: RouteMapProps) {
  const routeIndexes = useMemo(() => routeIndexById(routes), [routes]);
  const visibleFeatures = geojson.features.filter((feature) => {
    const id = feature.properties?.id;
    if (!id) {
      return false;
    }
    if (!selectedRouteId) {
      return true;
    }
    return id === selectedRouteId;
  });

  const bounds = mergeBounds(
    visibleFeatures
      .map((feature) => {
        if (feature.geometry.type !== "LineString") {
          return null;
        }
        return lineBounds(feature.geometry.coordinates);
      })
      .filter((value): value is [[number, number], [number, number]] => value !== null),
  );

  const focusRouteId = hoveredRouteId ?? selectedRouteId;
  const hasFocus = Boolean(focusRouteId);

  return (
    <MapContainer center={[35.681, 139.767]} zoom={10} className="route-map">
      <TileLayer
        attribution='<a href="https://maps.gsi.go.jp/development/ichiran.html">国土地理院</a>'
        url="https://cyberjapandata.gsi.go.jp/xyz/pale/{z}/{x}/{y}.png"
        maxNativeZoom={18}
      />
      <FitBounds bounds={bounds} />
      {visibleFeatures.map((feature) => {
        if (feature.geometry.type !== "LineString") {
          return null;
        }
        const id = feature.properties?.id ?? "";
        const index = routeIndexes.get(id) ?? 0;
        const color = colorForRoute(index);
        const isFocused = focusRouteId === id;
        const positions = feature.geometry.coordinates.map(([lng, lat]) => [lat, lng] as [number, number]);
        return (
          <Polyline
            key={id}
            positions={positions}
            pathOptions={{
              color,
              weight: isFocused ? 5 : 4,
              opacity: hasFocus ? (isFocused ? 1 : 0.35) : 0.9,
            }}
          />
        );
      })}
    </MapContainer>
  );
}
