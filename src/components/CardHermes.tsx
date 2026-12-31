import { useEffect, useState } from "react";
import type { FormEvent } from "react";

const KEY_STORAGE = "cytt-dash-key";

type Pendiente = { t: string; p: string };
type Categoria = { nombre: string; total: number };
type Finanzas = {
  mes: string;
  mesLabel: string;
  total: number;
  categorias: Categoria[];
  saldo: { fecha: string; monto: number } | null;
};
type Summary = { updated: string; pendientes: Pendiente[]; finanzas: Finanzas };

const clp = new Intl.NumberFormat("es-CL", { style: "currency", currency: "CLP", maximumFractionDigits: 0 });

export default function CardHermes() {
  const [key, setKey] = useState<string>(() => localStorage.getItem(KEY_STORAGE) ?? "");
  const [input, setInput] = useState("");
  const [data, setData] = useState<Summary | null>(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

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
  }

  function lock() {
    localStorage.removeItem(KEY_STORAGE);
    setKey("");
    setData(null);
    setError("");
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

  return (
    <section className="card wide" aria-label="Pendientes y finanzas">
      <div className="cols">
        <div>
          <p className="sub">Pendientes</p>
          <ul className="plist">
            {data.pendientes.length === 0 && <li className="empty">Nada pendiente</li>}
            {data.pendientes.map((p, i) => (
              <li key={i} data-prio={p.p}>
                <span className="pdot" aria-hidden="true" />
                {p.t}
              </li>
            ))}
          </ul>
        </div>
        <div>
          <p className="sub">Gastos · {f.mesLabel}</p>
          <p className="total">{clp.format(f.total)}</p>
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
        </div>
      </div>
      <button className="lock-link" onClick={lock}>
        Cerrar sesión
      </button>
    </section>
  );
}
