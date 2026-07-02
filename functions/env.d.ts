/// <reference types="@cloudflare/workers-types" />

export interface Env {
  DB: D1Database;
  ROUTES_BUCKET: R2Bucket;
  ADMIN_TOKEN: string;
}
