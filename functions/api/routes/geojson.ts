import { jsonResponse } from "../../lib/http";
import type { Env } from "../../env";

export const onRequestGet: PagesFunction<Env> = async (context) => {
  const keys = await context.env.ROUTES_BUCKET.list();

  const features = await Promise.all(
    keys.objects.map(async (object) => {
      const objectKey = object.key;
      const stored = await context.env.ROUTES_BUCKET.get(objectKey);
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
