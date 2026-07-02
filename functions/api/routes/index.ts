import { errorResponse, jsonResponse, rowToSummary } from "../../lib/http";
import type { Env } from "../../env";
import type { RouteRow } from "../../types";

export const onRequestGet: PagesFunction<Env> = async (context) => {
  const { results } = await context.env.DB.prepare(
    "SELECT id, title, date, url, geojson_storage_key, created_at, updated_at FROM routes ORDER BY date DESC, created_at DESC",
  ).all<RouteRow>();

  return jsonResponse({
    routes: results.map(rowToSummary),
  });
};

export const onRequestPost: PagesFunction<Env> = async () => {
  return errorResponse("POST /api/routes は Phase 1 で実装予定", 501);
};
