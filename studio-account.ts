import { createClient } from "npm:@supabase/supabase-js@2.120.1";
Deno.serve(async (req) => {
  const origin = req.headers.get("origin") || "";
  if (
    !origin ||
    ![
      "https://seo401b.github.io",
      "https://oti-english.netlify.app",
      ...(Deno.env.get("COMMUNITY_ORIGIN") || "")
        .split(",")
        .map((x) => x.trim()),
    ].includes(origin)
  )
    return new Response(null, { status: 403 });
  if (!origin || req.headers.get("origin") !== origin)
    return new Response(null, { status: 403 });
  const headers = {
    "Access-Control-Allow-Origin": origin,
    Vary: "Origin",
    "Access-Control-Allow-Headers":
      "authorization,apikey,content-type,x-client-info",
    "Access-Control-Allow-Methods": "POST,OPTIONS",
  };
  const reply = (status: number) =>
    Response.json({ ok: status === 200 }, { status, headers });
  if (req.method === "OPTIONS") return reply(200);
  try {
    const db = createClient(
      Deno.env.get("SUPABASE_URL")!,
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!,
      { auth: { persistSession: false } },
    );
    const token = req.headers.get("authorization")?.slice(7);
    if (!token) return reply(401);
    const {
      data: { user },
    } = await db.auth.getUser(token);
    if (!user) return reply(403);
    const { op, owner } = await req.json();
    const sid = JSON.parse(
      atob(token.split(".")[1].replaceAll("-", "+").replaceAll("_", "/")),
    ).session_id;
    const { error } = await db.rpc("member_reserve", {
      who: user.id,
      sid,
      task: "status",
      engine: "",
      amount: 0,
      digest_key: "",
    });
    if (error) return reply(403);
    if (op === "delete") {
      if (owner !== user.id) return reply(400);
      const result = await db.rpc("oti_withdraw", { who: user.id, sid });
      return reply(result.error ? 500 : 200);
    }
    if (op !== "reset") return reply(400);
    const reset = await db.rpc("studio_clear", { who: user.id });
    return reply(reset.error ? 500 : 200);
  } catch {
    return reply(400);
  }
});
