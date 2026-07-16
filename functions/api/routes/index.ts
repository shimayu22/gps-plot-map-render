import type { CreateRouteResponse } from "@shared/types";
import { requireAdmin } from "../../lib/auth";
import { gpxFileToFeature } from "../../lib/gpx";
import { errorResponse, jsonResponse, rowToSummary } from "../../lib/http";
import { parseRouteFormData } from "../../lib/validate";
import type { Env } from "../../env";
import type { RouteRow } from "../../types";

const ROUTE_SELECT =
  "SELECT id, title, date, url, geojson_storage_key, distance_meters, created_at, updated_at FROM routes";

export const onRequestGet: PagesFunction<Env> = async (context) => {
  const { results } = await context.env.DB.prepare(
    `${ROUTE_SELECT} ORDER BY date DESC, created_at DESC`,
  ).all<RouteRow>();

  return jsonResponse({
    routes: results.map(rowToSummary),
  });
};

export const onRequestPost: PagesFunction<Env> = async (context) => {
  const { request, env } = context;

  const authError = requireAdmin(request, env);
  if (authError) {
    return authError;
  }

  let formData: FormData;
  try {
    formData = await request.formData();
  } catch {
    return errorResponse("multipart/form-data を解析できません", 400);
  }

  let input;
  try {
    input = parseRouteFormData(formData);
  } catch (error) {
    const message = error instanceof Error ? error.message : "入力内容が不正です";
    return errorResponse(message, 400);
  }

  const id = crypto.randomUUID();
  const storageKey = `routes/${id}.geojson`;
  const now = new Date().toISOString();

  let feature;
  try {
    feature = await gpxFileToFeature({
      file: input.gpxFile,
      id,
      title: input.title,
      date: input.date,
      url: input.url,
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : "GPX の変換に失敗しました";
    return errorResponse(message, 400);
  }

  const distanceMeters = feature.properties.distanceMeters;

  try {
    await env.ROUTES_BUCKET.put(storageKey, JSON.stringify(feature), {
      httpMetadata: {
        contentType: "application/geo+json; charset=utf-8",
      },
    });

    await env.DB.prepare(
      `INSERT INTO routes (id, title, date, url, geojson_storage_key, distance_meters, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
    )
      .bind(id, input.title, input.date, input.url, storageKey, distanceMeters, now, now)
      .run();
  } catch {
    await env.ROUTES_BUCKET.delete(storageKey).catch(() => undefined);
    return errorResponse("ルートの保存に失敗しました", 500);
  }

  const response: CreateRouteResponse = {
    route: {
      id,
      title: input.title,
      date: input.date,
      url: input.url,
      distanceMeters,
      createdAt: now,
      updatedAt: now,
    },
  };

  return jsonResponse(response, { status: 201 });
};
