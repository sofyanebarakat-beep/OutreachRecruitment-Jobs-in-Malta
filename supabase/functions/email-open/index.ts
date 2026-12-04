// Email open tracking pixel: GET /functions/v1/email-open?t=<email_sends.token>
// Returns a 1×1 transparent GIF and records the open with public.email_track_event().
// Deploy in Supabase → Edge Functions → "Deploy a new function" → Via Editor, name: email-open,
// then turn OFF "Enforce JWT verification" (email apps cannot send a login token).
const GIF = Uint8Array.from(atob("R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7"), (c) => c.charCodeAt(0));

Deno.serve(async (req) => {
  const token = new URL(req.url).searchParams.get("t") ?? "";
  if (/^[0-9a-f-]{36}$/i.test(token)) {
    const url = Deno.env.get("SUPABASE_URL"), key = Deno.env.get("SUPABASE_ANON_KEY");
    try {
      await fetch(`${url}/rest/v1/rpc/email_track_event`, {
        method: "POST",
        headers: { apikey: key!, Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
        body: JSON.stringify({ p_token: token, p_kind: "open" }),
      });
    } catch (_) { /* never break the image */ }
  }
  return new Response(GIF, {
    headers: { "Content-Type": "image/gif", "Cache-Control": "no-store, no-cache, must-revalidate, max-age=0", "Access-Control-Allow-Origin": "*" },
  });
});
