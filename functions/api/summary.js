// GET /api/summary — devuelve el resumen del hub (pendientes + finanzas) guardado en KV.
// Requiere la cabecera "x-dash-key" (o ?key=) igual al secreto DASH_KEY.
export async function onRequestGet({ request, env }) {
  const url = new URL(request.url);
  const key = request.headers.get("x-dash-key") || url.searchParams.get("key") || "";
  const headers = { "content-type": "application/json; charset=utf-8", "cache-control": "no-store" };

  if (!env.DASH_KEY || key !== env.DASH_KEY) {
    return new Response(JSON.stringify({ error: "unauthorized" }), { status: 401, headers });
  }

  const data = await env.DATA.get("summary");
  if (!data) {
    return new Response(JSON.stringify({ error: "sin datos" }), { status: 404, headers });
  }
  return new Response(data, { headers });
}
