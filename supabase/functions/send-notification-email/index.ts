// Sends one notification email. Called only by the database (pg_net) with a shared secret,
// never by browsers. Required secrets: WEBHOOK_SECRET, RESEND_API_KEY, EMAIL_FROM.
// SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY are provided by Supabase automatically.
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.87.0";

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { "Content-Type": "application/json" } });

const escapeHtml = (value: unknown) =>
  String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");

// Constant-time string comparison so the secret cannot be guessed byte by byte.
const safeEqual = (a: string, b: string) => {
  const enc = new TextEncoder();
  const x = enc.encode(a);
  const y = enc.encode(b);
  let diff = x.length ^ y.length;
  for (let i = 0; i < Math.max(x.length, y.length); i++) diff |= (x[i] ?? 0) ^ (y[i] ?? 0);
  return diff === 0;
};

const EMOJI: Record<string, string> = {
  booking: "🎫",
  ride_match: "🚗",
  cancellation: "❌",
  sos: "🚨",
};

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

Deno.serve(async (req) => {
  if (req.method !== "POST") return json({ error: "Method not allowed" }, 405);

  const expected = Deno.env.get("WEBHOOK_SECRET");
  const provided = req.headers.get("x-webhook-secret") ?? "";
  if (!expected || !safeEqual(provided, expected)) return json({ error: "Unauthorized" }, 401);

  const resendKey = Deno.env.get("RESEND_API_KEY");
  const from = Deno.env.get("EMAIL_FROM"); // e.g. "Humsafar <notify@yourdomain.com>"
  if (!resendKey || !from) return json({ error: "Email is not configured" }, 503);

  let payload: { user_id?: string; title?: string; message?: string; type?: string };
  try {
    payload = await req.json();
  } catch {
    return json({ error: "Invalid JSON" }, 400);
  }
  const { user_id, title, message, type } = payload;
  if (!user_id || !UUID.test(user_id) || !title || !message) return json({ error: "Missing fields" }, 400);

  const supabase = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);
  const [{ data: priv }, { data: profile }] = await Promise.all([
    supabase.from("profile_private").select("email").eq("user_id", user_id).maybeSingle(),
    supabase.from("profiles").select("full_name").eq("id", user_id).maybeSingle(),
  ]);
  if (!priv?.email) return json({ success: false, reason: "no_email" });

  const emoji = EMOJI[type ?? ""] ?? "📢";
  const name = escapeHtml(profile?.full_name || "there");
  const safeTitle = escapeHtml(title);
  const safeMessage = escapeHtml(message).replace(/\n/g, "<br>");

  const html = `<!DOCTYPE html><html><body style="margin:0;padding:20px;background:#f5f5f5;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif">
<div style="max-width:500px;margin:0 auto;background:#fff;border-radius:12px;overflow:hidden">
<div style="background:#2563eb;color:#fff;padding:24px;text-align:center"><h1 style="margin:0;font-size:24px">Humsafar</h1></div>
<div style="padding:24px"><div style="font-size:44px;text-align:center">${emoji}</div>
<div style="font-size:20px;font-weight:600;color:#1f2937;margin:12px 0">${safeTitle}</div>
<div style="font-size:16px;color:#4b5563;line-height:1.6">Hi ${name},<br><br>${safeMessage}</div></div>
<div style="padding:16px 24px;background:#f9fafb;text-align:center;color:#9ca3af;font-size:12px">Humsafar: college carpooling</div>
</div></body></html>`;

  const res = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: { Authorization: `Bearer ${resendKey}`, "Content-Type": "application/json" },
    body: JSON.stringify({ from, to: [priv.email], subject: `${emoji} ${title}`.slice(0, 150), html }),
  });

  if (!res.ok) {
    console.error("Resend rejected the email", res.status);
    return json({ success: false, status: res.status }, 502);
  }
  return json({ success: true });
});
