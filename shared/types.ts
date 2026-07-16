export type RouteSummary = {
  id: string;
  title: string;
  date: string;
  url: string | null;
  distanceMeters: number | null;
  createdAt: string;
  updatedAt: string;
};

export type RouteGeoJsonFeature = GeoJSON.Feature<
  GeoJSON.LineString,
  {
    id: string;
    title: string;
    date: string;
    url: string | null;
    distanceMeters: number;
  }
>;

export type RoutesGeoJsonCollection = GeoJSON.FeatureCollection<
  GeoJSON.LineString,
  RouteGeoJsonFeature["properties"]
>;

export type CreateRouteResponse = {
  route: RouteSummary;
};

export type UpdateRouteResponse = {
  route: RouteSummary;
};

export type ApiError = {
  error: string;
};
