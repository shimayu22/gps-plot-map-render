import type { Env } from "../env";
import type { RouteRow } from "../types";

export async function findRouteById(env: Env, id: string): Promise<RouteRow | null> {
  return env.DB.prepare(
    "SELECT id, title, date, url, geojson_storage_key, created_at, updated_at FROM routes WHERE id = ?",
  )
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
