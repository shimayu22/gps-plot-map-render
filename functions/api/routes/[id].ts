import { requireAdmin } from "../../lib/auth";
import { deleteRouteById } from "../../lib/routes";
import { errorResponse, jsonResponse } from "../../lib/http";
import type { Env } from "../../env";

export const onRequestDelete: PagesFunction<Env> = async (context) => {
  const authError = requireAdmin(context.request, context.env);
  if (authError) {
    return authError;
  }

  const idParam = context.params.id;
  const id = Array.isArray(idParam) ? idParam[0] : idParam;
  if (!id) {
    return errorResponse("ルート ID が指定されていません", 400);
  }

  const deleted = await deleteRouteById(context.env, id);
  if (!deleted) {
    return errorResponse("ルートが見つかりません", 404);
  }

  return jsonResponse({ ok: true });
};
