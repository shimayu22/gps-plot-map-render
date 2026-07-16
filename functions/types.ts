export type RouteRow = {
  id: string;
  title: string;
  date: string;
  url: string | null;
  geojson_storage_key: string;
  distance_meters: number | null;
  created_at: string;
  updated_at: string;
};
