// ============================================================
// Edge Function: Admin "forgot password", e-mailed through Resend
// ============================================================
// Called signed out from the admin panel: { email }.
// If the address belongs to an office login, mints a one-time Supabase
// recovery link and sends it with the same Resend setup as the invite
// e-mail. The answer is identical either way.
// ============================================================

import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { ...corsHeaders, "Content-Type": "application/json" } });

const SENT = { success: true };
const APP_URL = "https://app.tachyo.co.uk";
// Where a reset link may send someone: the live panel, or a developer's own machine.
const ALLOWED = [APP_URL, "http://localhost:5173", "http://localhost:5174"];

serve(async (req: Request) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });

  try {
    const admin = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);
    const body = await req.json().catch(() => ({}));
    const email = String(body.email ?? "").trim().toLowerCase();
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email) || email.length > 200) {
      return json({ error: "Enter a valid e-mail address." }, 400);
    }
    const redirectTo = ALLOWED.includes(String(body.redirect_to ?? "").replace(/\/$/, ""))
      ? String(body.redirect_to)
      : APP_URL;

    const hourAgo = new Date(Date.now() - 3600_000).toISOString();
    const { count } = await admin
      .from("email_login_codes")
      .select("id", { count: "exact", head: true })
      .eq("purpose", "admin_reset")
      .eq("email", email)
      .gte("created_at", hourAgo);
    if ((count ?? 0) >= 3) return json({ error: "Too many reset requests. Try again in an hour." }, 429);

    const { data: log, error: logError } = await admin
      .from("email_login_codes")
      .insert({ purpose: "admin_reset", email, expires_at: new Date(Date.now() + 3600_000).toISOString() })
      .select("id")
      .single();
    if (logError) throw logError;

    const { data: role } = await admin.from("user_roles").select("email").eq("email", email).limit(1).maybeSingle();
    if (!role) return json(SENT);

    const { data: link, error: linkError } = await admin.auth.admin.generateLink({
      type: "recovery",
      email,
      options: { redirectTo },
    });
    if (linkError || !link?.properties?.hashed_token) {
      console.warn("admin-password-reset: no link:", linkError?.message);
      return json(SENT);
    }
    // The link goes straight to the panel, which trades the token for a sign-in
    // itself. Supabase's own redirect would fall back to its Site URL whenever the
    // panel's address isn't on its allow-list, and mail scanners can't use it up.
    const url = `${redirectTo.replace(/\/$/, "")}/?recovery_token=${encodeURIComponent(link.properties.hashed_token)}`;

    const key = Deno.env.get("RESEND_API_KEY");
    // Always a company address: never a provider's own sender.
    const configured = Deno.env.get("REPORT_FROM_EMAIL") ?? "";
    const from = configured.includes("@tachyo.co.uk") ? configured : "Tachyo <noreply@tachyo.co.uk>";
    if (!key) return json({ error: "E-mail is not set up. Contact Tachyo support." }, 503);

    const html = `<div style="font-family:Arial,sans-serif;color:#222;max-width:560px">
<p style="color:#CC0000;font-weight:900;margin:0">tachyo.</p>
<h2 style="margin:12px 0 4px">Reset your password</h2>
<p style="margin:0 0 20px">Click below to choose a new password for the Tachyo admin panel. The link works once and expires soon.</p>
<p style="margin:0 0 24px"><a href="${url}" style="background:#CC0000;color:#fff;padding:12px 24px;border-radius:8px;text-decoration:none;font-weight:800;display:inline-block">Choose a new password</a></p>
<p style="color:#888;font-size:12px">Didn't ask for this? Ignore this e-mail and your password stays as it is.</p>
</div>`;
    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        from,
        to: [email],
        reply_to: Deno.env.get("REPLY_TO_EMAIL") ?? "hello@tachyo.co.uk",
        subject: "Reset your Tachyo password",
        html,
      }),
    });
    if (!res.ok) {
      console.error("admin-password-reset: send failed:", res.status, await res.text().catch(() => ""));
      await admin.from("email_login_codes").delete().eq("id", log.id);
      return json({ error: "We couldn't send the e-mail. Try again in a moment." }, 502);
    }
    return json(SENT);
  } catch (err) {
    console.error("admin-password-reset:", err instanceof Error ? err.message : String(err));
    return json({ error: "Something went wrong. Please try again." }, 500);
  }
});
