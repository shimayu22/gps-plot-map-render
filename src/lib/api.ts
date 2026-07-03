import type { CreateRouteResponse, RouteSummary, RoutesGeoJsonCollection, UpdateRouteResponse } from "@shared/types";

const ADMIN_TOKEN_KEY = "gps-plot-map-render.admin-token";

export function getAdminToken(): string | null {
  return localStorage.getItem(ADMIN_TOKEN_KEY);
}

export function setAdminToken(token: string): void {
  localStorage.setItem(ADMIN_TOKEN_KEY, token);
}

function authHeaders(): HeadersInit {
  const token = getAdminToken();
  if (!token) {
    throw new Error("管理トークンが未設定です");
  }
  return { Authorization: `Bearer ${token}` };
}

export async function fetchRouteSummaries(): Promise<RouteSummary[]> {
  const response = await fetch("/api/routes");
  if (!response.ok) {
    throw new Error("ルート一覧の取得に失敗しました");
  }
  const data = (await response.json()) as { routes: RouteSummary[] };
  return data.routes;
}

export async function fetchRoutesGeoJson(): Promise<RoutesGeoJsonCollection> {
  const response = await fetch("/api/routes/geojson");
  if (!response.ok) {
    throw new Error("GeoJSON の取得に失敗しました");
  }
  return (await response.json()) as RoutesGeoJsonCollection;
}

export async function uploadRoute(formData: FormData): Promise<RouteSummary> {
  const response = await fetch("/api/routes", {
    method: "POST",
    headers: authHeaders(),
    body: formData,
  });

  if (!response.ok) {
    const data = (await response.json().catch(() => null)) as { error?: string } | null;
    throw new Error(data?.error ?? "アップロードに失敗しました");
  }

  const data = (await response.json()) as CreateRouteResponse;
  return data.route;
}

export async function deleteRoute(id: string): Promise<void> {
  const response = await fetch(`/api/routes/${id}`, {
    method: "DELETE",
    headers: authHeaders(),
  });

  if (!response.ok) {
    const data = (await response.json().catch(() => null)) as { error?: string } | null;
    throw new Error(data?.error ?? "削除に失敗しました");
  }
}

export type RouteMetadataUpdate = {
  title: string;
  date: string;
  url: string | null;
};

export async function updateRoute(id: string, metadata: RouteMetadataUpdate): Promise<RouteSummary> {
  const response = await fetch(`/api/routes/${id}`, {
    method: "PATCH",
    headers: {
      ...authHeaders(),
      "Content-Type": "application/json",
    },
    body: JSON.stringify(metadata),
  });

  if (!response.ok) {
    const data = (await response.json().catch(() => null)) as { error?: string } | null;
    throw new Error(data?.error ?? "更新に失敗しました");
  }

  const data = (await response.json()) as UpdateRouteResponse;
  return data.route;
}
