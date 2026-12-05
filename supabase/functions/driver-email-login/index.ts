// ============================================================
// Edge Function: Driver sign-in with an e-mailed code
// ============================================================
// Called signed out from the driver app.
//   { action: "request", email }        e-mails a 6-digit code (Resend)
//   { action: "verify",  email, code }  returns a one-time token_hash the
//                                       app exchanges for a real session
// The driver's Supabase Auth account is untouched (company + ID + PIN
// still works), and no code or address is ever readable from the client.
// ============================================================

import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { ...corsHeaders, "Content-Type": "application/json" } });

const CODE_MINUTES = 10;
const RESEND_WAIT_SECONDS = 60;
const MAX_PER_HOUR = 5;
const MAX_ATTEMPTS = 5;
const DEACTIVATED = "Your account has been deactivated. Please contact your manager.";
// Said whether or not the address is on file, so nobody can probe for employees.
const SENT = { success: true, message: "If that e-mail is on your company's list, a code is on its way." };
const BAD_CODE = "That code isn't right or has expired.";

async function sha256(text: string): Promise<string> {
  const buf = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(text));
  return [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, "0")).join("");
}

function newCode(): string {
  const n = new Uint32Array(1);
  // Reject the top of the range so every code is equally likely.
  do crypto.getRandomValues(n); while (n[0] >= 4294000000);
  return String(n[0] % 1000000).padStart(6, "0");
}

serve(async (req: Request) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });

  try {
    const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const admin = createClient(Deno.env.get("SUPABASE_URL")!, serviceKey);

    const body = await req.json().catch(() => ({}));
    const email = String(body.email ?? "").trim().toLowerCase();
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email) || email.length > 200) {
      return json({ error: "Enter a valid e-mail address." }, 400);
    }
    const hashOf = (code: string) => sha256(`${serviceKey}:${email}:${code}`);

    const { data: driver } = await admin
      .from("drivers")
      .select("id, full_name, is_active")
      .eq("email", email)
      .maybeSingle();

    if (body.action === "request") {
      const hourAgo = new Date(Date.now() - 3600_000).toISOString();
      const { data: recent } = await admin
        .from("email_login_codes")
        .select("created_at")
        .eq("purpose", "driver_login")
        .eq("email", email)
        .gte("created_at", hourAgo)
        .order("created_at", { ascending: false });
      if (recent && recent.length > 0) {
        const since = (Date.now() - new Date(recent[0].created_at).getTime()) / 1000;
        if (since < RESEND_WAIT_SECONDS) {
          return json({ error: `Please wait ${Math.ceil(RESEND_WAIT_SECONDS - since)} seconds before asking for another code.` }, 429);
        }
        if (recent.length >= MAX_PER_HOUR) {
          return json({ error: "Too many codes requested. Try again in an hour." }, 429);
        }
      }

      const usable = !!driver && driver.is_active !== false;
      const code = newCode();
      // A row is written for unknown addresses too, so the limits behave the same.
      const { data: row, error: insertError } = await admin
        .from("email_login_codes")
        .insert({
          purpose: "driver_login",
          email,
          driver_id: usable ? driver!.id : null,
          code_hash: usable ? await hashOf(code) : null,
          expires_at: new Date(Date.now() + CODE_MINUTES * 60_000).toISOString(),
        })
        .select("id")
        .single();
      if (insertError) throw insertError;
      if (!usable) return json(SENT);

      const key = Deno.env.get("RESEND_API_KEY");
      const from = Deno.env.get("REPORT_FROM_EMAIL");
      if (!key || !from) return json({ error: "E-mail is not set up yet. Please contact your manager." }, 503);

      const html = `<div style="font-family:Arial,sans-serif;color:#222;max-width:480px">
<p style="color:#CC0000;font-weight:900;margin:0">tachyo.</p>
<h2 style="margin:12px 0 4px">Your sign-in code</h2>
<p style="font-size:34px;font-weight:900;letter-spacing:8px;margin:12px 0">${code}</p>
<p style="margin:0 0 16px">Type it into the Tachyo app. It works once and expires in ${CODE_MINUTES} minutes.</p>
<p style="color:#888;font-size:12px">Didn't ask for this? You can ignore this e-mail.</p>
</div>`;
      const res = await fetch("https://api.resend.com/emails", {
        method: "POST",
        headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
        body: JSON.stringify({
          from,
          to: [email],
          reply_to: Deno.env.get("REPLY_TO_EMAIL") ?? "hello@tachyo.co.uk",
          subject: `${code} is your Tachyo sign-in code`,
          html,
        }),
      });
      if (!res.ok) {
        console.error("driver-email-login: send failed:", res.status, await res.text().catch(() => ""));
        // Don't count a code that never left against the driver's limit.
        await admin.from("email_login_codes").delete().eq("id", row.id);
        return json({ error: "We couldn't send the e-mail. Try again in a moment." }, 502);
      }
      return json(SENT);
    }

    if (body.action === "verify") {
      const code = String(body.code ?? "").replace(/\D/g, "");
      if (code.length !== 6) return json({ error: "Enter the 6-digit code." }, 400);

      const { data: row } = await admin
        .from("email_login_codes")
        .select("id, driver_id, code_hash, attempts")
        .eq("purpose", "driver_login")
        .eq("email", email)
        .is("used_at", null)
        .gte("expires_at", new Date().toISOString())
        .order("created_at", { ascending: false })
        .limit(1)
        .maybeSingle();
      if (!row) return json({ error: BAD_CODE }, 400);
      if (row.attempts >= MAX_ATTEMPTS) return json({ error: "Too many wrong tries. Ask for a new code." }, 429);

      // Count the try before comparing, and only if nobody else counted it first.
      const { data: counted } = await admin
        .from("email_login_codes")
        .update({ attempts: row.attempts + 1 })
        .eq("id", row.id)
        .eq("attempts", row.attempts)
        .select("id");
      if (!counted?.length) return json({ error: "Please try again." }, 429);

      if (!row.code_hash || row.code_hash !== await hashOf(code) || !driver || row.driver_id !== driver.id) {
        return json({ error: BAD_CODE }, 400);
      }
      if (driver.is_active === false) return json({ error: DEACTIVATED }, 403);

      const { data: used } = await admin
        .from("email_login_codes")
        .update({ used_at: new Date().toISOString() })
        .eq("id", row.id)
        .is("used_at", null)
        .select("id");
      if (!used?.length) return json({ error: BAD_CODE }, 400);

      const { data: account, error: accountError } = await admin.auth.admin.getUserById(driver.id);
      if (accountError || !account?.user?.email) throw accountError ?? new Error("driver has no login");
      const { data: link, error: linkError } = await admin.auth.admin.generateLink({
        type: "magiclink",
        email: account.user.email,
      });
      if (linkError || !link?.properties?.hashed_token) throw linkError ?? new Error("no token");
      return json({ success: true, token_hash: link.properties.hashed_token });
    }

    return json({ error: "Unknown action." }, 400);
  } catch (err) {
    console.error("driver-email-login:", err instanceof Error ? err.message : String(err));
    return json({ error: "Something went wrong. Please try again." }, 500);
  }
});
