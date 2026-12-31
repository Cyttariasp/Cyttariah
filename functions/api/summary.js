// /api/summary — resumen del hub (pendientes + finanzas) guardado en KV.
// GET  : devuelve summary.json (requiere cabecera x-dash-key o ?key=)
// POST : marca un pendiente como hecho ({ "id": "..." }) y lo mueve a la cola
//        "done" para que el sync del host lo pase a pendientes.md.
const JSON_HEADERS = { "content-type": "application/json; charset=utf-8", "cache-control": "no-store" };

function authorized(request, env) {
  const url = new URL(request.url);
  const key = request.headers.get("x-dash-key") || url.searchParams.get("key") || "";
  return Boolean(env.DASH_KEY) && key === env.DASH_KEY;
}

function todayChile() {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "America/Santiago" }).format(new Date());
}

export async function onRequestGet({ request, env }) {
  if (!authorized(request, env)) {
    return new Response(JSON.stringify({ error: "unauthorized" }), { status: 401, headers: JSON_HEADERS });
  }
  const data = await env.DATA.get("summary");
  if (!data) {
    return new Response(JSON.stringify({ error: "sin datos" }), { status: 404, headers: JSON_HEADERS });
  }
  return new Response(data, { headers: JSON_HEADERS });
}

export async function onRequestPost({ request, env }) {
  if (!authorized(request, env)) {
    return new Response(JSON.stringify({ error: "unauthorized" }), { status: 401, headers: JSON_HEADERS });
  }

  let body;
  try {
    body = await request.json();
  } catch {
    return new Response(JSON.stringify({ error: "bad json" }), { status: 400, headers: JSON_HEADERS });
  }
  const id = typeof body?.id === "string" ? body.id : "";

  if (body?.add === true) {
    // agregar pendiente desde la web
    const t = typeof body.t === "string" ? body.t.trim().replace(/\s+/g, " ") : "";
    const p = body.p === "alta" || body.p === "baja" ? body.p : "media";
    if (!t || t.length > 200) {
      return new Response(JSON.stringify({ error: "texto inválido" }), { status: 400, headers: JSON_HEADERS });
    }
    const buffer = await crypto.subtle.digest("SHA-1", new TextEncoder().encode(t.toLowerCase()));
    const newId = [...new Uint8Array(buffer)].map((b) => b.toString(16).padStart(2, "0")).join("").slice(0, 8);

    const rawAdd = await env.DATA.get("summary");
    if (!rawAdd) {
      return new Response(JSON.stringify({ error: "sin datos" }), { status: 404, headers: JSON_HEADERS });
    }
    const sa = JSON.parse(rawAdd);
    sa.pendientes = Array.isArray(sa.pendientes) ? sa.pendientes : [];
    if (!sa.pendientes.some((x) => x.id === newId)) {
      sa.pendientes.unshift({ id: newId, t, p });
      sa.updated = new Date().toISOString().replace(/\.\d{3}Z$/, "Z");
      await env.DATA.put("summary", JSON.stringify(sa));

      // cola para que sync_site.py lo escriba en pendientes.md
      const araw = await env.DATA.get("added");
      let a = [];
      try {
        a = araw ? JSON.parse(araw) : [];
      } catch {
        a = [];
      }
      if (!a.some((x) => x && x.id === newId)) {
        a.push({ id: newId, t, p });
        await env.DATA.put("added", JSON.stringify(a));
      }
    }
    return new Response(JSON.stringify(sa), { headers: JSON_HEADERS });
  }

  if (!id) {
    return new Response(JSON.stringify({ error: "falta id" }), { status: 400, headers: JSON_HEADERS });
  }

  const raw = await env.DATA.get("summary");
  if (!raw) {
    return new Response(JSON.stringify({ error: "sin datos" }), { status: 404, headers: JSON_HEADERS });
  }

  const s = JSON.parse(raw);
  s.pendientes = Array.isArray(s.pendientes) ? s.pendientes : [];
  s.completadas = Array.isArray(s.completadas) ? s.completadas : [];
  const undo = body?.undo === true;

  if (undo) {
    // deshacer: vuelve a pendientes (prioridad media) y avisa al sync del host
    const cidx = s.completadas.findIndex((c) => c && c.id === id);
    if (cidx !== -1) {
      const [c] = s.completadas.splice(cidx, 1);
      s.pendientes.push({ id: c.id || id, t: c.t, p: c.p || "media" });
      s.updated = new Date().toISOString().replace(/\.\d{3}Z$/, "Z");
      await env.DATA.put("summary", JSON.stringify(s));

      const uraw = await env.DATA.get("undone");
      let u = [];
      try {
        u = uraw ? JSON.parse(uraw) : [];
      } catch {
        u = [];
      }
      if (!u.includes(id)) {
        u.push(id);
        await env.DATA.put("undone", JSON.stringify(u));
      }
    }
    return new Response(JSON.stringify(s), { headers: JSON_HEADERS });
  }

  const idx = s.pendientes.findIndex((p) => p.id === id);
  if (idx !== -1) {
    const [p] = s.pendientes.splice(idx, 1);
    s.completadas = [{ id: p.id, t: p.t, fecha: todayChile(), p: p.p }, ...s.completadas].slice(0, 12);
    s.updated = new Date().toISOString().replace(/\.\d{3}Z$/, "Z");
    await env.DATA.put("summary", JSON.stringify(s));

    // cola para que sync_site.py lo deje en pendientes.md ("Terminados recientes")
    const qraw = await env.DATA.get("done");
    let q = [];
    try {
      q = qraw ? JSON.parse(qraw) : [];
    } catch {
      q = [];
    }
    if (!q.includes(id)) {
      q.push(id);
      await env.DATA.put("done", JSON.stringify(q));
    }
  }

  return new Response(JSON.stringify(s), { headers: JSON_HEADERS });
}
