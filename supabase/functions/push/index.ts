import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "jsr:@supabase/supabase-js@2";
import * as webpush from "jsr:@negrel/webpush@0.5.0";

// QuestNest phone notifications (Web Push).
// actions: key (public VAPID key), sub / unsub (this device), send (notify the family's other devices),
// remind (called every 15 minutes by the database scheduler with a secret: sends each child's "still to do" reminder).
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

    if (action === "remind") return json(await remind(String(b.secret ?? "")));

    const fid = String(b.family_id ?? "");
    const userClient = createClient(url, Deno.env.get("SUPABASE_ANON_KEY")!, { global: { headers: { Authorization: req.headers.get("Authorization") ?? "" } } });
    const { data: who } = await userClient.auth.getUser(); // verifies the caller's sign-in token
    const { data: member } = fid ? await userClient.rpc("is_member", { fid }) : { data: false };
    if (!who?.user || !member) return json({ error: "not_granted" }, 403);

    if (action === "sub") {
      const s = b.sub ?? {};
      if (typeof s.endpoint !== "string" || !/^https:\/\//.test(s.endpoint) || !s.keys?.p256dh || !s.keys?.auth) return json({ error: "bad_sub" }, 400);
      const { error } = await admin.from("push_subs").upsert({ endpoint: s.endpoint, family_id: fid, user_id: who.user.id, device: String(b.device ?? "").slice(0, 40), label: String(b.label ?? "").slice(0, 40), kid: /^(g4|g1)$/.test(String(b.kid ?? "")) ? String(b.kid) : "", tz: String(b.tz ?? "").slice(0, 60), p256dh: s.keys.p256dh, auth: s.keys.auth });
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
      const { data: subs } = await admin.from("push_subs").select("endpoint,p256dh,auth,device,kid").eq("family_id", fid);
      const to = String(b.to ?? "parents");
      const targets = (subs ?? []).filter((s: any) => s.device !== String(b.device ?? "") && (to === "all" || !s.kid));
      const msg = JSON.stringify({ title: String(b.title ?? "QuestNest").slice(0, 80), body: String(b.body ?? "").slice(0, 160), tag: String(b.tag ?? "qn").slice(0, 40), url: to === "all" ? "/" : "/?open=requests" });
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


// ---------- reminders ----------
const DEF = { on: true, kids: true, parents: true, morn: "07:00", times: ["16:30", "18:30", "20:00"] };
const mins = (t: string) => { const m = /^(\d{2}):(\d{2})$/.exec(t); return m ? +m[1] * 60 + +m[2] : -1; };
function localNow(tz: string) {
  let z = tz || "America/Chicago";
  try { new Intl.DateTimeFormat("en-CA", { timeZone: z }); } catch { z = "America/Chicago"; }
  const p = Object.fromEntries(new Intl.DateTimeFormat("en-CA", { timeZone: z, year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", hourCycle: "h23" }).formatToParts(new Date()).map((x) => [x.type, x.value]));
  return { date: `${p.year}-${p.month}-${p.day}`, min: +p.hour * 60 + +p.minute };
}
const parse = (v: any) => { try { return typeof v === "string" ? JSON.parse(v) : null; } catch { return null; } };
async function remind(secret: string) {
  const { data: sec } = await admin.from("app_secrets").select("value").eq("name", "cron").maybeSingle();
  if (!secret || !sec?.value?.s || secret !== sec.value.s) return { error: "not_granted" };
  const { data: subs } = await admin.from("push_subs").select("endpoint,p256dh,auth,family_id,kid,tz");
  const fams = [...new Set((subs ?? []).map((s: any) => s.family_id))];
  if (!fams.length) return { ok: true, sent: 0 };
  const { data: docs } = await admin.from("docs").select("family_id,id,body").in("family_id", fams).in("id", ["k~todo", "k~remind", "k~kids"]);
  const F: Record<string, any> = {};
  for (const d of docs ?? []) (F[d.family_id] ??= {})[d.id] = parse((d as any).body?.v);
  const { appServer } = await server();
  let sent = 0;
  for (const s of subs ?? []) {
    const f = F[s.family_id] ?? {}, cfg = Object.assign({}, DEF, f["k~remind"] ?? {});
    if (!cfg.on) continue;
    const times = (Array.isArray(cfg.times) ? cfg.times : DEF.times).filter((t: string) => mins(t) >= 0).sort();
    const now = localNow(s.tz);
    const mt = typeof cfg.morn === "string" && mins(cfg.morn) >= 0 ? cfg.morn : DEF.morn;
    if (s.kid && cfg.kids && now.min >= mins(mt) && now.min < mins(mt) + 20) {
      const t = (f["k~todo"] ?? {})[s.kid], kn = String((f["k~kids"] ?? {})?.[s.kid]?.name ?? "");
      const items = t && t.date === now.date && !t.off ? (t.morn ?? []) : null;
      if (items && !items.length) continue;
      const { error } = await admin.from("remind_log").insert({ endpoint: s.endpoint, day: now.date, slot: "m" + mt });
      if (error) continue;
      const body = items ? items.join(", ") : "Open QuestNest for your morning list.";
      try { await appServer.subscribe({ endpoint: s.endpoint, keys: { p256dh: s.p256dh, auth: s.auth } }).pushTextMessage(JSON.stringify({ title: `☀️ Good morning${kn ? " " + kn : ""}!`, body: body.slice(0, 170), tag: "remind-m", url: "/" }), { ttl: 1800, urgency: "normal" }); sent++; } catch (e: any) { const st = e?.response?.status; if (st === 404 || st === 410) await admin.from("push_subs").delete().eq("endpoint", s.endpoint); }
      continue;
    }
    const idx = times.findIndex((t: string) => now.min >= mins(t) && now.min < mins(t) + 20);
    if (idx < 0) continue;
    const last = idx === times.length - 1, todo = f["k~todo"] ?? {}, kids = f["k~kids"] ?? {};
    const nm = (k: string) => String(kids?.[k]?.name ?? (k === "g4" ? "Big Bro" : "Little Sis"));
    let title = "", body = "";
    if (s.kid) {
      if (!cfg.kids) continue;
      const t = todo[s.kid];
      if (!t || t.date !== now.date) { if (idx !== 0) continue; title = `⏰ Hi ${nm(s.kid)}!`; body = "Open QuestNest to see today's list."; }
      else {
        if (t.off) continue;
        const items = [...(t.items ?? []), ...(last ? (t.bed ?? []) : [])];
        if (!items.length) continue;
        title = `⏰ ${nm(s.kid)}, still to do today`; body = items.join(", ");
      }
    } else {
      if (!last || !cfg.parents) continue;
      const lines: string[] = [];
      for (const k of ["g4", "g1"]) { const t = todo[k]; if (!t || t.date !== now.date || t.off) continue; const items = [...(t.items ?? []), ...(t.bed ?? [])]; lines.push(items.length ? `${nm(k)}: ${items.length} left (${items.join(", ")})` : `${nm(k)}: all done ✅`); }
      if (!lines.length) continue;
      title = "📋 Today's check-in"; body = lines.join(" · ");
    }
    const { error } = await admin.from("remind_log").insert({ endpoint: s.endpoint, day: now.date, slot: times[idx] });
    if (error) continue; // already sent for this time today
    try {
      await appServer.subscribe({ endpoint: s.endpoint, keys: { p256dh: s.p256dh, auth: s.auth } }).pushTextMessage(JSON.stringify({ title: title.slice(0, 80), body: body.slice(0, 170), tag: "remind-" + (s.kid || "p"), url: "/" }), { ttl: 1800, urgency: "normal" });
      sent++;
    } catch (e: any) {
      const st = e?.response?.status;
      if (st === 404 || st === 410) await admin.from("push_subs").delete().eq("endpoint", s.endpoint);
    }
  }
  await admin.from("remind_log").delete().lt("at", new Date(Date.now() - 3 * 86400_000).toISOString());
  return { ok: true, sent };
}
