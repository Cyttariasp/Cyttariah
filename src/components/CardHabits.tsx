import { useEffect, useState } from "react";
import type { FormEvent } from "react";

const KEY_STORAGE = "cytt-dash-key";
const TZ = "America/Santiago";

type Habit = { id: string; n: string; days: string[] };

const dayFmt = new Intl.DateTimeFormat("en-CA", { timeZone: TZ });
const dayStr = (d: Date) => dayFmt.format(d);
const todayStr = () => dayStr(new Date());

function lastDays(n: number): string[] {
  const out: string[] = [];
  for (let i = n - 1; i >= 0; i--) out.push(dayStr(new Date(Date.now() - i * 86400000)));
  return out;
}

function shiftDay(ds: string, delta: number): string {
  const d = new Date(`${ds}T12:00:00Z`);
  d.setUTCDate(d.getUTCDate() + delta);
  return d.toISOString().slice(0, 10);
}

function streakOf(days: string[]): number {
  const set = new Set(days);
  const today = todayStr();
  let cur = set.has(today) ? today : shiftDay(today, -1);
  let n = 0;
  while (set.has(cur)) {
    n++;
    cur = shiftDay(cur, -1);
  }
  return n;
}

export default function CardHabits() {
  const [key, setKey] = useState<string>(() => localStorage.getItem(KEY_STORAGE) ?? "");
  const [habits, setHabits] = useState<Habit[] | null>(null);
  const [error, setError] = useState("");
  const [name, setName] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    const onChange = () => setKey(localStorage.getItem(KEY_STORAGE) ?? "");
    window.addEventListener("cytt-key", onChange);
    return () => window.removeEventListener("cytt-key", onChange);
  }, []);

  useEffect(() => {
    if (!key) {
      setHabits(null);
      return;
    }
    let alive = true;
    setError("");
    fetch("/api/habits", { headers: { "x-dash-key": key } })
      .then(async (res) => {
        if (!res.ok) throw new Error(String(res.status));
        return (await res.json()) as { habits: Habit[] };
      })
      .then((d) => {
        if (alive) setHabits(d.habits ?? []);
      })
      .catch(() => {
        if (alive) setError("No se pudieron cargar los hábitos.");
      });
    return () => {
      alive = false;
    };
  }, [key]);

  async function post(body: unknown): Promise<Habit[] | null> {
    try {
      const res = await fetch("/api/habits", {
        method: "POST",
        headers: { "content-type": "application/json", "x-dash-key": key },
        body: JSON.stringify(body),
      });
      if (!res.ok) throw new Error(String(res.status));
      const d = (await res.json()) as { habits: Habit[] };
      setHabits(d.habits ?? []);
      setError("");
      return d.habits ?? [];
    } catch {
      setError("No se pudo guardar, intenta de nuevo.");
      return null;
    }
  }

  async function addHab(e: FormEvent) {
    e.preventDefault();
    const n = name.trim();
    if (!n || busy) return;
    setBusy(true);
    await post({ action: "add", name: n });
    setName("");
    setBusy(false);
  }

  function toggle(h: Habit, day: string) {
    // optimista: actualiza al instante
    setHabits((prev) =>
      prev
        ? prev.map((x) =>
            x.id === h.id
              ? { ...x, days: x.days.includes(day) ? x.days.filter((d) => d !== day) : [...x.days, day].sort() }
              : x,
          )
        : prev,
    );
    void post({ action: "toggle", id: h.id, day });
  }

  function del(id: string) {
    setHabits((prev) => (prev ? prev.filter((x) => x.id !== id) : prev));
    void post({ action: "del", id });
  }

  if (!key) {
    return (
      <section className="card wide habits" aria-label="Hábitos">
        <p className="sub">Hábitos</p>
        <p className="lock-hint">Ingresa la clave en «Datos personales» para ver tus hábitos.</p>
      </section>
    );
  }

  const days7 = lastDays(7);
  const today = todayStr();

  return (
    <section className="card wide habits" aria-label="Hábitos">
      <p className="sub">Hábitos</p>
      <form className="addform" onSubmit={addHab}>
        <input value={name} onChange={(e) => setName(e.target.value)} placeholder="Nuevo hábito…" aria-label="Nuevo hábito" maxLength={40} />
        <button type="submit" disabled={busy || !name.trim()} aria-label="Agregar hábito">
          +
        </button>
      </form>
      {habits === null && !error && <p className="foot">cargando…</p>}
      {habits && habits.length === 0 && <p className="foot">Sin hábitos todavía. Agrega uno arriba y marca los días.</p>}
      {habits && habits.length > 0 && (
        <ul className="hlist">
          {habits.map((h) => {
            const doneToday = h.days.includes(today);
            const st = streakOf(h.days);
            return (
              <li key={h.id} className="habit">
                <button
                  type="button"
                  className={"pcheck" + (doneToday ? " hdone" : "")}
                  onClick={() => toggle(h, today)}
                  aria-pressed={doneToday}
                  aria-label={`${doneToday ? "Desmarcar" : "Marcar"} hoy: ${h.n}`}
                >
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                    <path d="M5 13l4 4L19 7" />
                  </svg>
                </button>
                <span className="hname" title={h.n}>
                  {h.n}
                </span>
                <span className="hdots" role="group" aria-label="Últimos 7 días (clic para marcar/desmarcar)">
                  {days7.map((d) => (
                    <i
                      key={d}
                      className={h.days.includes(d) ? "on" : undefined}
                      data-today={d === today ? "1" : undefined}
                      title={d}
                      role="button"
                      tabIndex={0}
                      onClick={() => toggle(h, d)}
                      onKeyDown={(e) => {
                        if (e.key === "Enter" || e.key === " ") {
                          e.preventDefault();
                          toggle(h, d);
                        }
                      }}
                    />
                  ))}
                </span>
                <span className="hstreak" title="Racha en días">
                  {st > 0 ? `${st}d` : "—"}
                </span>
                <button type="button" className="hdel" onClick={() => del(h.id)} aria-label={`Eliminar ${h.n}`} title="Eliminar">
                  ×
                </button>
              </li>
            );
          })}
        </ul>
      )}
      {error && <p className="errline">{error}</p>}
    </section>
  );
}
