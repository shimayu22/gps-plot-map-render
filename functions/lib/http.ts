import type { RouteSummary } from "@shared/types";
import type { RouteRow } from "../types";

export function rowToSummary(row: RouteRow): RouteSummary {
  return {
    id: row.id,
    title: row.title,
    date: row.date,
    url: row.url,
    distanceMeters: row.distance_meters,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

export function jsonResponse(data: unknown, init: ResponseInit = {}): Response {
  const headers = new Headers(init.headers);
  headers.set("content-type", "application/json; charset=utf-8");
  return new Response(JSON.stringify(data), { ...init, headers });
}

export function errorResponse(message: string, status: number): Response {
  return jsonResponse({ error: message }, { status });
}

export function isAuthorized(request: Request, adminToken: string): boolean {
  const header = request.headers.get("authorization");
  if (!header?.startsWith("Bearer ")) {
    return false;
  }
  return header.slice("Bearer ".length) === adminToken;
}
