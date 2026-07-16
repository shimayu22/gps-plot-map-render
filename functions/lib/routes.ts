import { distanceMetersFromCoordinates } from "../../shared/distance";
import type { RouteMetadataInput } from "./validate";
import type { RouteSummary } from "@shared/types";
import type { RouteGeoJsonFeature } from "@shared/types";
import { rowToSummary } from "./http";
import type { Env } from "../env";
import type { RouteRow } from "../types";

const ROUTE_SELECT =
  "SELECT id, title, date, url, geojson_storage_key, distance_meters, created_at, updated_at FROM routes";

export async function findRouteById(env: Env, id: string): Promise<RouteRow | null> {
  return env.DB.prepare(`${ROUTE_SELECT} WHERE id = ?`)
    .bind(id)
    .first<RouteRow>();
}

export async function deleteRouteById(env: Env, id: string): Promise<boolean> {
  const row = await findRouteById(env, id);
  if (!row) {
    return false;
  }

  await env.ROUTES_BUCKET.delete(row.geojson_storage_key);
  await env.DB.prepare("DELETE FROM routes WHERE id = ?").bind(id).run();
  return true;
}

export async function updateRouteMetadata(
  env: Env,
  id: string,
  input: RouteMetadataInput,
): Promise<RouteSummary | null> {
  const row = await findRouteById(env, id);
  if (!row) {
    return null;
  }

  const stored = await env.ROUTES_BUCKET.get(row.geojson_storage_key);
  if (!stored) {
    return null;
  }

  const feature = await stored.json<RouteGeoJsonFeature>();
  if (feature.geometry?.type !== "LineString") {
    return null;
  }

  const distanceMeters =
    row.distance_meters ??
    (typeof feature.properties?.distanceMeters === "number"
      ? feature.properties.distanceMeters
      : distanceMetersFromCoordinates(feature.geometry.coordinates));

  const updatedFeature: RouteGeoJsonFeature = {
    ...feature,
    properties: {
      id,
      title: input.title,
      date: input.date,
      url: input.url,
      distanceMeters,
    },
  };

  const now = new Date().toISOString();

  await env.ROUTES_BUCKET.put(row.geojson_storage_key, JSON.stringify(updatedFeature), {
    httpMetadata: {
      contentType: "application/geo+json; charset=utf-8",
    },
  });

  await env.DB.prepare(
    "UPDATE routes SET title = ?, date = ?, url = ?, updated_at = ? WHERE id = ?",
  )
    .bind(input.title, input.date, input.url, now, id)
    .run();

  const updated: RouteRow = {
    ...row,
    title: input.title,
    date: input.date,
    url: input.url,
    updated_at: now,
  };

  return rowToSummary(updated);
}
