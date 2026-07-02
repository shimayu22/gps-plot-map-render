import { jsonResponse } from "../../lib/http";
import type { Env } from "../../env";

export const onRequestGet: PagesFunction<Env> = async (context) => {
  const { results } = await context.env.DB.prepare(
    "SELECT geojson_storage_key FROM routes ORDER BY date DESC, created_at DESC",
  ).all<{ geojson_storage_key: string }>();

  const features = await Promise.all(
    results.map(async (row) => {
      const stored = await context.env.ROUTES_BUCKET.get(row.geojson_storage_key);
      if (!stored) {
        return null;
      }
      return stored.json<GeoJSON.Feature>();
    }),
  );

  const collection: GeoJSON.FeatureCollection = {
    type: "FeatureCollection",
    features: features.filter((feature): feature is GeoJSON.Feature => feature !== null),
  };

  return jsonResponse(collection);
};
