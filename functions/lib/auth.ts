import { errorResponse, isAuthorized } from "./http";
import type { Env } from "../env";

export function requireAdmin(request: Request, env: Env): Response | null {
  if (!env.ADMIN_TOKEN) {
    return errorResponse("サーバー設定が不完全です（ADMIN_TOKEN 未設定）", 500);
  }
  if (!isAuthorized(request, env.ADMIN_TOKEN)) {
    return errorResponse("認証に失敗しました", 401);
  }
  return null;
}
