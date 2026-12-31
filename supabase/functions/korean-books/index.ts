// Korean titles and covers from Kakao (Daum) book search. Needs the secret KAKAO_REST_KEY.
const cors = { "Access-Control-Allow-Origin": "*", "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type", "Access-Control-Allow-Methods": "POST, OPTIONS" };
const reply = (body: unknown) => new Response(JSON.stringify(body), { headers: { ...cors, "Content-Type": "application/json" } });

function publicKey() {
  try { const k = JSON.parse(Deno.env.get("SUPABASE_PUBLISHABLE_KEYS") ?? "{}").default; if (k) return k; } catch { /* older projects */ }
  return Deno.env.get("SUPABASE_ANON_KEY") ?? "";
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  const key = Deno.env.get("KAKAO_REST_KEY");
  if (!key) return reply({ off: true, books: [] });
  const who = await fetch(`${Deno.env.get("SUPABASE_URL")}/auth/v1/user`, { headers: { apikey: publicKey(), Authorization: req.headers.get("Authorization") ?? "" } });
  if (!who.ok) return reply({ off: true, books: [] });
  // Only the owner and friends, like the photo reader, so strangers can't use up the Kakao quota.
  const ok = await fetch(`${Deno.env.get("SUPABASE_URL")}/rest/v1/rpc/take_photo`, { method: "POST", headers: { apikey: publicKey(), Authorization: req.headers.get("Authorization") ?? "", "Content-Type": "application/json" }, body: JSON.stringify({ use_one: false }) });
  if (!ok.ok || !["ok", "limit"].includes(await ok.json())) return reply({ off: true, books: [] });
  let body: { isbn?: string; query?: string };
  try { body = await req.json(); } catch { return reply({ books: [] }); }
  const isbn = String(body.isbn ?? "").replace(/[^\dX]/gi, ""), q = isbn || String(body.query ?? "").trim().slice(0, 100);
  if (!q) return reply({ books: [] });
  const r = await fetch(`https://dapi.kakao.com/v3/search/book?size=6&query=${encodeURIComponent(q)}${isbn ? "&target=isbn" : ""}`, { headers: { Authorization: `KakaoAK ${key}` } });
  if (!r.ok) { console.error("kakao", r.status, (await r.text()).slice(0, 300)); return reply({ off: r.status === 401 || r.status === 403, books: [] }); }
  const docs = (await r.json()).documents ?? [];
  return reply({ books: docs.map((d: { title: string; authors: string[]; isbn: string; thumbnail: string }) => ({
    title: d.title, author: (d.authors ?? []).join(", "), isbn: String(d.isbn ?? "").split(" ").find((x) => x.length === 13) ?? "", cover: String(d.thumbnail ?? "").replace(/^http:/, "https:") })) });
});
