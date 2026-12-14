import { useEffect, useMemo } from "react";
import {
  LayersControl,
  MapContainer,
  Polyline,
  TileLayer,
  useMap,
} from "react-leaflet";
import type { RouteSummary, RoutesGeoJsonCollection } from "@shared/types";
import { colorForRoute, lineBounds, mergeBounds } from "../lib/map";
import { routeIndexById } from "../lib/routes";
import "leaflet/dist/leaflet.css";

type RouteMapProps = {
  routes: RouteSummary[];
  geojson: RoutesGeoJsonCollection;
  selectedRouteId: string | null;
  hoveredRouteId?: string | null;
  baseMapSwitchable?: boolean;
};

type BaseMapDefinition = {
  id: string;
  name: string;
  url: string;
  minNativeZoom: number;
  maxNativeZoom: number;
};

const GSI_ATTRIBUTION =
  '<a href="https://maps.gsi.go.jp/development/ichiran.html">国土地理院</a>';

// 先頭の地図を初期表示にする。
// 白地図は配信ズームが 5〜14 のため、範囲外のズームは Leaflet に拡大・縮小させる。
const BASE_MAPS: BaseMapDefinition[] = [
  {
    id: "pale",
    name: "淡色地図",
    url: "https://cyberjapandata.gsi.go.jp/xyz/pale/{z}/{x}/{y}.png",
    minNativeZoom: 2,
    maxNativeZoom: 18,
  },
  {
    id: "blank",
    name: "白地図",
    url: "https://cyberjapandata.gsi.go.jp/xyz/blank/{z}/{x}/{y}.png",
    minNativeZoom: 5,
    maxNativeZoom: 14,
  },
];

function BaseMapTileLayer({ baseMap }: { baseMap: BaseMapDefinition }) {
  return (
    <TileLayer
      attribution={GSI_ATTRIBUTION}
      url={baseMap.url}
      minNativeZoom={baseMap.minNativeZoom}
      maxNativeZoom={baseMap.maxNativeZoom}
    />
  );
}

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
  baseMapSwitchable = true,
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
      .filter(
        (value): value is [[number, number], [number, number]] =>
          value !== null,
      ),
  );

  const focusRouteId = hoveredRouteId ?? selectedRouteId;
  const hasFocus = Boolean(focusRouteId);

  return (
    <MapContainer center={[35.681, 139.767]} zoom={10} className="route-map">
      {baseMapSwitchable ? (
        <LayersControl position="topright" collapsed={false}>
          {BASE_MAPS.map((baseMap, index) => (
            <LayersControl.BaseLayer
              key={baseMap.id}
              checked={index === 0}
              name={baseMap.name}
            >
              <BaseMapTileLayer baseMap={baseMap} />
            </LayersControl.BaseLayer>
          ))}
        </LayersControl>
      ) : (
        // CSS で非表示にしないのは、PC で白地図を選んだ後に狭い幅へ変わると白地図のまま固定されるため。
        <BaseMapTileLayer baseMap={BASE_MAPS[0]} />
      )}
      <FitBounds bounds={bounds} />
      {visibleFeatures.map((feature) => {
        if (feature.geometry.type !== "LineString") {
          return null;
        }
        const id = feature.properties?.id ?? "";
        const index = routeIndexes.get(id) ?? 0;
        const color = colorForRoute(index);
        const isFocused = focusRouteId === id;
        const positions = feature.geometry.coordinates.map(
          ([lng, lat]) => [lat, lng] as [number, number],
        );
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
