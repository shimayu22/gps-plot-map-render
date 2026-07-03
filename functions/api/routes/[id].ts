import { requireAdmin } from "../../lib/auth";
import { deleteRouteById, updateRouteMetadata } from "../../lib/routes";
import { errorResponse, jsonResponse } from "../../lib/http";
import { parseRouteMetadataJson } from "../../lib/validate";
import type { Env } from "../../env";

function routeIdFromParams(params: Record<string, string | string[] | undefined>): string | null {
  const idParam = params.id;
  const id = Array.isArray(idParam) ? idParam[0] : idParam;
  return id ?? null;
}

export const onRequestPatch: PagesFunction<Env> = async (context) => {
  const authError = requireAdmin(context.request, context.env);
  if (authError) {
    return authError;
  }

  const id = routeIdFromParams(context.params);
  if (!id) {
    return errorResponse("ルート ID が指定されていません", 400);
  }

  let body: unknown;
  try {
    body = await context.request.json();
  } catch {
    return errorResponse("JSON を解析できません", 400);
  }

  let input;
  try {
    input = parseRouteMetadataJson(body);
  } catch (error) {
    const message = error instanceof Error ? error.message : "入力内容が不正です";
    return errorResponse(message, 400);
  }

  const route = await updateRouteMetadata(context.env, id, input);
  if (!route) {
    return errorResponse("ルートが見つかりません", 404);
  }

  return jsonResponse({ route });
};

export const onRequestDelete: PagesFunction<Env> = async (context) => {
  const authError = requireAdmin(context.request, context.env);
  if (authError) {
    return authError;
  }

  const id = routeIdFromParams(context.params);
  if (!id) {
    return errorResponse("ルート ID が指定されていません", 400);
  }

  const deleted = await deleteRouteById(context.env, id);
  if (!deleted) {
    return errorResponse("ルートが見つかりません", 404);
  }

  return jsonResponse({ ok: true });
};
