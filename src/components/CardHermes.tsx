import { useEffect, useState } from "react";
import type { FormEvent } from "react";

const KEY_STORAGE = "cytt-dash-key";
const PRIO_LABEL = { alta: "Alta prioridad", media: "Media", baja: "Baja" } as const;

type Pendiente = { id: string; t: string; p: string };
type Completada = { id?: string; t: string; fecha?: string; p?: string };
type Categoria = { nombre: string; total: number };
type Serie = { label: string; total: number };
type Movimiento = { f: string; c: string; m: number; cat: string };
type Finanzas = {
  mes: string;
  mesLabel: string;
  total: number;
  categorias: Categoria[];
  saldo: { fecha: string; monto: number } | null;
  mensual?: Serie[];
  semanal?: Serie[];
  movimientos?: Movimiento[];
};
type Summary = {
  updated: string;
  pendientes: Pendiente[];
  completadas?: Completada[];
  finanzas: Finanzas;
};

const clp = new Intl.NumberFormat("es-CL", { style: "currency", currency: "CLP", maximumFractionDigits: 0 });
const hoyChile = () =>
  new Intl.DateTimeFormat("en-CA", { timeZone: "America/Santiago" }).format(new Date());

export default function CardHermes({ section = "todo" }: { section?: "todo" | "pendientes" | "finanzas" }) {
  const [key, setKey] = useState<string>(() => localStorage.getItem(KEY_STORAGE) ?? "");
  const [input, setInput] = useState("");
  const [data, setData] = useState<Summary | null>(null);
  const [error, setError] = useState("");
  const [markErr, setMarkErr] = useState("");
  const [loading, setLoading] = useState(false);
  const [marked, setMarked] = useState<Record<string, boolean>>({});
  const [newText, setNewText] = useState("");
  const [newPrio, setNewPrio] = useState<"alta" | "media" | "baja">("media");
  const [adding, setAdding] = useState(false);

  useEffect(() => {
    if (!key) return;
    let alive = true;
    setLoading(true);
    setError("");
    fetch("/api/summary", { headers: { "x-dash-key": key } })
      .then(async (res) => {
        if (res.status === 401) throw new Error("Clave incorrecta");
        if (!res.ok) throw new Error("No se pudieron cargar los datos");
        return res.json() as Promise<Summary>;
      })
      .then((json) => {
        if (alive) setData(json);
      })
      .catch((err: unknown) => {
        if (!alive) return;
        setData(null);
        setError(err instanceof Error ? err.message : "Error");
      })
      .finally(() => {
        if (alive) setLoading(false);
      });
    return () => {
      alive = false;
    };
  }, [key]);

  function submit(e: FormEvent) {
    e.preventDefault();
    const clean = input.trim();
    if (!clean) return;
    localStorage.setItem(KEY_STORAGE, clean);
    setKey(clean);
    setInput("");
    window.dispatchEvent(new Event("cytt-key"));
  }

  function lock() {
    localStorage.removeItem(KEY_STORAGE);
    setKey("");
    setData(null);
    setError("");
    setMarked({});
    window.dispatchEvent(new Event("cytt-key"));
  }

  async function complete(p: Pendiente) {
    if (marked[p.id]) return;
    setMarkErr("");
    setMarked((m) => ({ ...m, [p.id]: true }));
    try {
      const res = await fetch("/api/summary", {
        method: "POST",
        headers: { "content-type": "application/json", "x-dash-key": key },
        body: JSON.stringify({ id: p.id }),
      });
      if (!res.ok) throw new Error(String(res.status));
      // deja ver la palomita unos segundos y luego la manda a "Completadas"
      setTimeout(() => {
        setData((d) => {
          if (!d) return d;
          return {
            ...d,
            pendientes: d.pendientes.filter((x) => x.id !== p.id),
            completadas: [{ t: p.t, fecha: hoyChile() }, ...(d.completadas ?? [])].slice(0, 12),
          };
        });
        setMarked((m) => {
          const n = { ...m };
          delete n[p.id];
          return n;
        });
      }, 2400);
    } catch {
      setMarked((m) => {
        const n = { ...m };
        delete n[p.id];
        return n;
      });
      setMarkErr("No se pudo guardar, intenta de nuevo.");
    }
  }

  async function addPend(e: FormEvent) {
    e.preventDefault();
    const t = newText.trim();
    if (!t) return;
    setAdding(true);
    setMarkErr("");
    try {
      const res = await fetch("/api/summary", {
        method: "POST",
        headers: { "content-type": "application/json", "x-dash-key": key },
        body: JSON.stringify({ add: true, t, p: newPrio }),
      });
      if (!res.ok) throw new Error(String(res.status));
      const s = (await res.json()) as Summary;
      setData(s);
      setNewText("");
    } catch {
      setMarkErr("No se pudo agregar, intenta de nuevo.");
    } finally {
      setAdding(false);
    }
  }

  async function undo(c: Completada) {
    if (!c.id) return;
    setMarkErr("");
    try {
      const res = await fetch("/api/summary", {
        method: "POST",
        headers: { "content-type": "application/json", "x-dash-key": key },
        body: JSON.stringify({ id: c.id, undo: true }),
      });
      if (!res.ok) throw new Error(String(res.status));
      setData((d) => {
        if (!d) return d;
        return {
          ...d,
          completadas: (d.completadas ?? []).filter((x) => !(x.t === c.t && (x.id ?? "") === (c.id ?? ""))),
          pendientes: [...d.pendientes, { id: c.id as string, t: c.t, p: c.p ?? "media" }],
        };
      });
    } catch {
      setMarkErr("No se pudo deshacer, intenta de nuevo.");
    }
  }

  if (!data) {
    return (
      <section className="card wide" aria-label="Datos personales">
        <p className="sub">Datos personales</p>
        <p className="lock-hint">Ingresa la clave para ver pendientes y finanzas.</p>
        <form className="lock-form" onSubmit={submit}>
          <input
            type="password"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="clave"
            autoComplete="current-password"
            aria-label="Clave"
          />
          <button type="submit" disabled={loading}>
            {loading ? "…" : "Abrir"}
          </button>
        </form>
        {error && <p className="lock-err">{error}</p>}
      </section>
    );
  }

  const f = data.finanzas;
  const maxCat = Math.max(1, ...f.categorias.map((c) => c.total));
  const maxMes = Math.max(1, ...(f.mensual ?? []).map((x) => x.total));
  const maxSem = Math.max(1, ...(f.semanal ?? []).map((x) => x.total));
  const pct = f.saldo && f.saldo.monto > 0 ? Math.min(100, Math.round((f.total / f.saldo.monto) * 100)) : 0;
  const completadas = data.completadas ?? [];
  const rank: Record<string, number> = { alta: 0, media: 1, baja: 2 };
  const pendientesOrdenados = [...data.pendientes].sort((a, b) => (rank[a.p] ?? 1) - (rank[b.p] ?? 1));

  return (
    <section className="card wide" aria-label="Pendientes y finanzas">
      <div className={section === "todo" ? "cols" : "cols solo"}>
        {section !== "finanzas" && (
        <div>
          <p className="sub">Pendientes</p>
          <form className="addform" onSubmit={addPend}>
            <input
              value={newText}
              onChange={(e) => setNewText(e.target.value)}
              placeholder="Nuevo pendiente…"
              aria-label="Nuevo pendiente"
              maxLength={200}
            />
            <select value={newPrio} onChange={(e) => setNewPrio(e.target.value as "alta" | "media" | "baja")} aria-label="Prioridad">
              <option value="alta">Alta</option>
              <option value="media">Media</option>
              <option value="baja">Baja</option>
            </select>
            <button type="submit" disabled={adding || !newText.trim()} aria-label="Agregar pendiente">
              +
            </button>
          </form>
          {pendientesOrdenados.length === 0 && (
            <ul className="plist">
              <li className="empty">Nada pendiente</li>
            </ul>
          )}
          {(["alta", "media", "baja"] as const).map((prio) => {
            const items = pendientesOrdenados.filter((p) => (p.p ?? "media") === prio);
            if (items.length === 0) return null;
            return (
              <div className="pgroup" key={prio}>
                <p className="pglabel" data-prio={prio}>
                  {PRIO_LABEL[prio]}
                </p>
                <ul className="plist">
                  {items.map((p) => {
                    const done = Boolean(marked[p.id]);
                    return (
                      <li key={p.id} data-prio={p.p} className={done ? "done" : undefined}>
                        <button
                          type="button"
                          className="pcheck"
                          onClick={() => complete(p)}
                          aria-pressed={done}
                          aria-label={`Marcar como hecho: ${p.t}`}
                        >
                          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                            <path d="M5 13l4 4L19 7" />
                          </svg>
                        </button>
                        <span className="ptext">{p.t}</span>
                      </li>
                    );
                  })}
                </ul>
              </div>
            );
          })}
          {markErr && <p className="errline">{markErr}</p>}
          {completadas.length > 0 && (
            <details className="donebox">
              <summary>Completadas · {completadas.length}</summary>
              <ul>
                {completadas.map((c, i) => (
                  <li key={c.id ?? i}>
                    <button
                      type="button"
                      className="pcheck"
                      onClick={() => undo(c)}
                      aria-label={`Desmarcar: ${c.t}`}
                      title="Desmarcar"
                    >
                      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                        <path d="M5 13l4 4L19 7" />
                      </svg>
                    </button>
                    <span>
                      {c.t}
                      {c.fecha ? <em> · {c.fecha}</em> : null}
                    </span>
                  </li>
                ))}
              </ul>
            </details>
          )}
        </div>
        )}
        {section !== "pendientes" && (
        <div>
          <p className="sub">Gastos · {f.mesLabel}</p>
          <p className="total">{clp.format(f.total)}</p>
          {section === "todo" ? (
            <>
              {f.saldo && (
                <div className="budget">
                  <div
                    className="bbar"
                    role="progressbar"
                    aria-valuemin={0}
                    aria-valuemax={100}
                    aria-valuenow={pct}
                    aria-label="Porcentaje del saldo usado este mes"
                  >
                    <i style={{ width: `${pct}%` }} />
                  </div>
                  <div className="blab">
                    <span>Gastado {clp.format(f.total)}</span>
                    <span className="bpct">{pct}%</span>
                  </div>
                  <p className="foot">
                    de {clp.format(f.saldo.monto)} disponibles · quedan {clp.format(Math.max(0, f.saldo.monto - f.total))}
                  </p>
                </div>
              )}
              {(f.movimientos ?? []).length > 0 && (
                <div className="chartwrap">
                  <p className="ct">Últimos gastos</p>
                  <ul className="movs">
                    {(f.movimientos ?? []).slice(0, 4).map((x, i) => (
                      <li key={i}>
                        <span className="mfd">
                          {x.f.slice(8)}/{x.f.slice(5, 7)}
                        </span>
                        <span className="mnc" title={x.c}>
                          {x.c}
                        </span>
                        <span className="mmv">{clp.format(x.m)}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </>
          ) : (
            <>
              <div className="bars">
                {f.categorias.map((c) => (
                  <div className="barrow" key={c.nombre}>
                    <span className="bl">{c.nombre}</span>
                    <div className="bar">
                      <i style={{ width: `${Math.round((c.total / maxCat) * 100)}%` }} />
                    </div>
                    <span className="bv">{clp.format(c.total)}</span>
                  </div>
                ))}
              </div>
              {f.saldo && (
                <p className="foot">
                  Saldo al {f.saldo.fecha}: {clp.format(f.saldo.monto)}
                </p>
              )}

          {(f.mensual ?? []).length > 0 && (
            <div className="chartwrap">
              <p className="ct">Por mes</p>
              <div className="chart">
                {(f.mensual ?? []).map((x) => (
                  <div className="cbar" key={x.label} title={clp.format(x.total)}>
                    <i style={{ height: `${Math.max(3, Math.round((x.total / maxMes) * 100))}%` }} />
                    <span>{x.label}</span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {(f.semanal ?? []).length > 0 && (
            <div className="chartwrap">
              <p className="ct">Por semana</p>
              <div className="chart small">
                {(f.semanal ?? []).map((x) => (
                  <div className="cbar" key={x.label} title={clp.format(x.total)}>
                    <i style={{ height: `${Math.max(3, Math.round((x.total / maxSem) * 100))}%` }} />
                    <span>{x.label}</span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {(f.movimientos ?? []).length > 0 && (
            <div className="chartwrap">
              <p className="ct">Últimos movimientos</p>
              <ul className="movs">
                {(f.movimientos ?? []).map((x, i) => (
                  <li key={i}>
                    <span className="mfd">
                      {x.f.slice(8)}/{x.f.slice(5, 7)}
                    </span>
                    <span className="mnc" title={x.c}>
                      {x.c}
                    </span>
                    <span className="mmv">{clp.format(x.m)}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}
            </>
          )}
        </div>
        )}
      </div>
      <button className="lock-link" onClick={lock}>
        Cerrar sesión
      </button>
    </section>
  );
}
