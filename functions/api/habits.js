// /api/habits — hábitos con racha (KV clave "habits").
// GET  : lista de hábitos [{id, n, days:[YYYY-MM-DD]}]
// POST : {action:"add", name} | {action:"toggle", id, day} | {action:"del", id}
const JSON_HEADERS = { "content-type": "application/json; charset=utf-8", "cache-control": "no-store" };

function authorized(request, env) {
  const url = new URL(request.url);
  const key = request.headers.get("x-dash-key") || url.searchParams.get("key") || "";
  return Boolean(env.DASH_KEY) && key === env.DASH_KEY;
}

async function load(env) {
  const raw = await env.DATA.get("habits");
  try {
    const h = raw ? JSON.parse(raw) : [];
    return Array.isArray(h) ? h : [];
  } catch {
    return [];
  }
}

async function save(env, habits) {
  await env.DATA.put("habits", JSON.stringify(habits));
}

export async function onRequestGet({ request, env }) {
  if (!authorized(request, env)) {
    return new Response(JSON.stringify({ error: "unauthorized" }), { status: 401, headers: JSON_HEADERS });
  }
  return new Response(JSON.stringify({ habits: await load(env) }), { headers: JSON_HEADERS });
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

  const habits = await load(env);
  const action = body?.action;

  if (action === "add") {
    const name = typeof body.name === "string" ? body.name.trim().replace(/\s+/g, " ") : "";
    if (!name || name.length > 40) {
      return new Response(JSON.stringify({ error: "nombre inválido" }), { status: 400, headers: JSON_HEADERS });
    }
    const id = (crypto.randomUUID ? crypto.randomUUID() : String(Date.now())).slice(0, 8);
    habits.push({ id, n: name, days: [] });
    await save(env, habits);
    return new Response(JSON.stringify({ habits }), { headers: JSON_HEADERS });
  }

  if (action === "toggle") {
    const id = typeof body.id === "string" ? body.id : "";
    const day = typeof body.day === "string" && /^\d{4}-\d{2}-\d{2}$/.test(body.day) ? body.day : "";
    if (!id || !day) {
      return new Response(JSON.stringify({ error: "faltan datos" }), { status: 400, headers: JSON_HEADERS });
    }
    const h = habits.find((x) => x && x.id === id);
    if (h) {
      h.days = Array.isArray(h.days) ? h.days : [];
      if (h.days.includes(day)) h.days = h.days.filter((d) => d !== day);
      else h.days.push(day);
      h.days.sort();
      h.days = h.days.slice(-120);
      await save(env, habits);
    }
    return new Response(JSON.stringify({ habits }), { headers: JSON_HEADERS });
  }

  if (action === "del") {
    const id = typeof body.id === "string" ? body.id : "";
    const rest = habits.filter((x) => x && x.id !== id);
    await save(env, rest);
    return new Response(JSON.stringify({ habits: rest }), { headers: JSON_HEADERS });
  }

  return new Response(JSON.stringify({ error: "acción desconocida" }), { status: 400, headers: JSON_HEADERS });
}
