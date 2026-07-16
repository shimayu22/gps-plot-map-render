import { distanceMetersFromCoordinates } from "../../shared/distance";
import type { RouteGeoJsonFeature } from "@shared/types";
import type { Env } from "../env";

type RouteBackfillRow = {
  id: string;
  geojson_storage_key: string;
  distance_meters: number | null;
};

export type BackfillDistanceResult = {
  updated: number;
  skipped: number;
  errors: string[];
};

export async function backfillRouteDistances(env: Env): Promise<BackfillDistanceResult> {
  const { results } = await env.DB.prepare(
    "SELECT id, geojson_storage_key, distance_meters FROM routes ORDER BY date DESC, created_at DESC",
  ).all<RouteBackfillRow>();

  let updated = 0;
  let skipped = 0;
  const errors: string[] = [];

  for (const row of results) {
    if (row.distance_meters != null) {
      skipped += 1;
      continue;
    }

    try {
      const stored = await env.ROUTES_BUCKET.get(row.geojson_storage_key);
      if (!stored) {
        errors.push(`${row.id}: GeoJSON が見つかりません`);
        continue;
      }

      const feature = await stored.json<RouteGeoJsonFeature>();
      if (feature.geometry?.type !== "LineString") {
        errors.push(`${row.id}: LineString ではありません`);
        continue;
      }

      const distanceMeters = distanceMetersFromCoordinates(feature.geometry.coordinates);
      const updatedFeature: RouteGeoJsonFeature = {
        ...feature,
        properties: {
          ...feature.properties,
          id: row.id,
          distanceMeters,
        },
      };

      await env.ROUTES_BUCKET.put(row.geojson_storage_key, JSON.stringify(updatedFeature), {
        httpMetadata: {
          contentType: "application/geo+json; charset=utf-8",
        },
      });

      await env.DB.prepare("UPDATE routes SET distance_meters = ? WHERE id = ?")
        .bind(distanceMeters, row.id)
        .run();

      updated += 1;
    } catch (error) {
      const message = error instanceof Error ? error.message : "不明なエラー";
      errors.push(`${row.id}: ${message}`);
    }
  }

  return { updated, skipped, errors };
}
