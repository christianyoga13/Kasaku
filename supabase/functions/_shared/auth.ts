import { createServiceRoleClient } from "./supabase.ts";

export type ApiTokenScope = "ingest" | "summary" | "quick_add";

export interface AuthenticatedToken {
  userId: string;
  tokenId: string;
}

export async function sha256Hex(input: string): Promise<string> {
  const data = new TextEncoder().encode(input);
  const hashBuffer = await crypto.subtle.digest("SHA-256", data);
  return Array.from(new Uint8Array(hashBuffer))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

export async function authenticateApiToken(
  req: Request,
  requiredScope: ApiTokenScope
): Promise<AuthenticatedToken | null> {
  const authHeader = req.headers.get("authorization") ?? "";
  const match = authHeader.match(/^Bearer\s+(.+)$/i);
  if (!match) return null;

  const rawToken = match[1].trim();
  if (!rawToken || rawToken.length < 16) return null;

  const tokenHash = await sha256Hex(rawToken);
  const supabase = createServiceRoleClient();

  const { data, error } = await supabase
    .from("api_tokens")
    .select("id, user_id")
    .eq("token_hash", tokenHash)
    .eq("scope", requiredScope)
    .is("revoked_at", null)
    .maybeSingle();

  if (error || !data) {
    return null;
  }

  // Best-effort update last_used_at
  await supabase
    .from("api_tokens")
    .update({ last_used_at: new Date().toISOString() })
    .eq("id", data.id);

  return {
    userId: data.user_id,
    tokenId: data.id,
  };
}
