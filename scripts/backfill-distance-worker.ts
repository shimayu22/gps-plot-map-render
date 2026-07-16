import { backfillRouteDistances } from "../functions/lib/backfill-distance";
import type { Env } from "../functions/env";

export default {
  async fetch(_request: Request, env: Env): Promise<Response> {
    const result = await backfillRouteDistances(env);
    return Response.json(result);
  },
} satisfies ExportedHandler<Env>;
