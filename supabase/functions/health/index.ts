import { authenticateApiToken } from "../_shared/auth.ts";
import { createServiceRoleClient } from "../_shared/supabase.ts";

function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "content-type": "application/json; charset=utf-8" },
  });
}

Deno.serve(async (req: Request) => {
  if (req.method !== "GET") {
    return jsonResponse({ error: "Method not allowed" }, 405);
  }

  const auth = await authenticateApiToken(req, "ingest");
  if (!auth) {
    return jsonResponse({ error: "Unauthorized" }, 401);
  }

  const supabase = createServiceRoleClient();
  const { error } = await supabase
    .from("categories")
    .select("id")
    .eq("user_id", auth.userId)
    .limit(1);

  if (error) {
    console.error("Health check failed:", error.code);
    return jsonResponse({ status: "error" }, 500);
  }

  return jsonResponse({
    status: "ok",
    timestamp: new Date().toISOString(),
  });
});
