import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "jsr:@supabase/supabase-js@2";
import * as webpush from "jsr:@negrel/webpush@0.5.0";

// QuestNest phone notifications (Web Push).
// actions: key (public VAPID key), sub / unsub (this device), send (notify the family's other devices).
// VAPID keys are generated on first use and kept in app_secrets (service role only).
const HOURLY_LIMIT = 80;
const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
};
const json = (b: unknown, s = 200) => new Response(JSON.stringify(b), { status: s, headers: { ...cors, "Content-Type": "application/json" } });

const url = Deno.env.get("SUPABASE_URL")!;
const admin = createClient(url, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);
let cached: { appServer: any; publicKey: string } | null = null;

async function server() {
  if (cached) return cached;
  const { data } = await admin.from("app_secrets").select("value").eq("name", "vapid").maybeSingle();
  let exported = data?.value as any;
  if (!exported) {
    const keys = await webpush.generateVapidKeys({ extractable: true });
    exported = await webpush.exportVapidKeys(keys);
    const { error } = await admin.from("app_secrets").insert({ name: "vapid", value: exported });
    if (error) { // another request created it first
      const again = await admin.from("app_secrets").select("value").eq("name", "vapid").single();
      exported = again.data!.value;
    }
  }
  const vapidKeys = await webpush.importVapidKeys(exported, { extractable: false });
  const appServer = await webpush.ApplicationServer.new({ contactInformation: "mailto:support@questnest.app", vapidKeys });
  const publicKey = await webpush.exportApplicationServerKey(vapidKeys);
  cached = { appServer, publicKey };
  return cached;
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  // the public key is public: GET returns it without sign-in. Everything else checks the user's sign-in below.
  if (req.method === "GET") { try { return json({ key: (await server()).publicKey }); } catch (e) { console.error("key error", String((e as Error)?.message ?? e)); return json({ error: "server" }, 500); } }
  if (req.method !== "POST") return json({ error: "method" }, 405);
  let b: Record<string, any>;
  try { b = await req.json(); } catch { return json({ error: "bad_request" }, 400); }
  const action = String(b.action ?? "");
  try {
    if (action === "key") return json({ key: (await server()).publicKey });

    const fid = String(b.family_id ?? "");
    const userClient = createClient(url, Deno.env.get("SUPABASE_ANON_KEY")!, { global: { headers: { Authorization: req.headers.get("Authorization") ?? "" } } });
    const { data: who } = await userClient.auth.getUser(); // verifies the caller's sign-in token
    const { data: member } = fid ? await userClient.rpc("is_member", { fid }) : { data: false };
    if (!who?.user || !member) return json({ error: "not_granted" }, 403);

    if (action === "sub") {
      const s = b.sub ?? {};
      if (typeof s.endpoint !== "string" || !/^https:\/\//.test(s.endpoint) || !s.keys?.p256dh || !s.keys?.auth) return json({ error: "bad_sub" }, 400);
      const { error } = await admin.from("push_subs").upsert({ endpoint: s.endpoint, family_id: fid, user_id: who.user.id, device: String(b.device ?? "").slice(0, 40), label: String(b.label ?? "").slice(0, 40), p256dh: s.keys.p256dh, auth: s.keys.auth });
      if (error) return json({ error: "db" }, 500);
      return json({ ok: true });
    }
    if (action === "unsub") {
      await admin.from("push_subs").delete().eq("endpoint", String(b.endpoint ?? "")).eq("family_id", fid);
      return json({ ok: true });
    }
    if (action === "send") {
      const since = new Date(Date.now() - 3600_000).toISOString();
      const { count } = await admin.from("push_log").select("*", { count: "exact", head: true }).eq("family_id", fid).gte("at", since);
      if ((count ?? 0) >= HOURLY_LIMIT) return json({ error: "rate_limited" }, 429);
      await admin.from("push_log").insert({ family_id: fid });
      const { data: subs } = await admin.from("push_subs").select("endpoint,p256dh,auth,device").eq("family_id", fid);
      const targets = (subs ?? []).filter((s: any) => s.device !== String(b.device ?? ""));
      const msg = JSON.stringify({ title: String(b.title ?? "QuestNest").slice(0, 80), body: String(b.body ?? "").slice(0, 160), tag: String(b.tag ?? "qn").slice(0, 40), url: "/?open=requests" });
      const { appServer } = await server();
      let sent = 0;
      await Promise.all(targets.map(async (s: any) => {
        try {
          await appServer.subscribe({ endpoint: s.endpoint, keys: { p256dh: s.p256dh, auth: s.auth } }).pushTextMessage(msg, { ttl: 3600, urgency: "high" });
          sent++;
        } catch (e: any) {
          const st = e?.response?.status;
          if (st === 404 || st === 410 || (typeof e?.isGone === "function" && e.isGone())) await admin.from("push_subs").delete().eq("endpoint", s.endpoint);
          console.error("push failed", st, String(e?.message ?? e).slice(0, 200));
        }
      }));
      await admin.from("push_log").delete().lt("at", new Date(Date.now() - 86400_000).toISOString());
      return json({ ok: true, sent, devices: targets.length });
    }
    if (action === "status") {
      const { data } = await admin.from("push_subs").select("endpoint").eq("endpoint", String(b.endpoint ?? "")).eq("family_id", fid).maybeSingle();
      return json({ on: !!data });
    }
    return json({ error: "unknown_action" }, 400);
  } catch (e) {
    console.error("push error", String((e as Error)?.message ?? e).slice(0, 300));
    return json({ error: "server" }, 500);
  }
});
