import webpush from "npm:web-push@3.6.7";
import { createServiceRoleClient } from "./supabase.ts";

export interface PushNotificationPayload {
  title: string;
  body: string;
  url?: string;
}

let vapidInitialized = false;

function ensureVapidConfigured(): boolean {
  if (vapidInitialized) return true;

  const publicKey = Deno.env.get("VAPID_PUBLIC_KEY")?.trim();
  const privateKey = Deno.env.get("VAPID_PRIVATE_KEY")?.trim();
  const subject =
    Deno.env.get("VAPID_SUBJECT")?.trim() || "mailto:admin@kasaku.app";

  if (!publicKey || !privateKey) {
    return false;
  }

  webpush.setVapidDetails(subject, publicKey, privateKey);
  vapidInitialized = true;
  return true;
}

export async function sendWebPushToUser(
  userId: string,
  payload: PushNotificationPayload
): Promise<number> {
  if (!ensureVapidConfigured()) {
    return 0;
  }

  const supabase = createServiceRoleClient();
  const { data: subs } = await supabase
    .from("push_subscriptions")
    .select("id, endpoint, p256dh, auth")
    .eq("user_id", userId)
    .eq("is_active", true);

  if (!subs || subs.length === 0) return 0;

  let delivered = 0;
  const serialized = JSON.stringify({
    title: payload.title,
    body: payload.body,
    url: payload.url ?? "/",
  });

  for (const sub of subs) {
    try {
      await webpush.sendNotification(
        {
          endpoint: sub.endpoint,
          keys: {
            p256dh: sub.p256dh,
            auth: sub.auth,
          },
        },
        serialized
      );
      delivered += 1;
    } catch (err) {
      const statusCode =
        typeof err === "object" && err !== null && "statusCode" in err
          ? Number((err as { statusCode?: number }).statusCode)
          : 0;
      // Deactivate expired/unsubscribed endpoints automatically
      if (statusCode === 404 || statusCode === 410) {
        await supabase
          .from("push_subscriptions")
          .update({ is_active: false })
          .eq("id", sub.id);
      } else {
        console.error("Web Push delivery error:", statusCode);
      }
    }
  }

  return delivered;
}
