export type View = "inicio" | "pendientes" | "finanzas";

type Props = { view: View; onChange: (v: View) => void };

const iconProps = { viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: 1.8, strokeLinecap: "round", strokeLinejoin: "round" } as const;

export default function Sidebar({ view, onChange }: Props) {
  return (
    <aside className="side">
      <div className="side-brand">
        <span className="brand">cyttaria</span>
      </div>
      <nav aria-label="Secciones">
        <button type="button" className={view === "inicio" ? "act" : undefined} onClick={() => onChange("inicio")}>
          <svg {...iconProps} aria-hidden="true">
            <path d="M3 10.5 12 3l9 7.5" />
            <path d="M5.5 9.5V21h13V9.5" />
          </svg>
          Inicio
        </button>
        <button
          type="button"
          className={view === "pendientes" ? "act" : undefined}
          onClick={() => onChange("pendientes")}
        >
          <svg {...iconProps} aria-hidden="true">
            <rect x="4" y="4" width="16" height="16" rx="4" />
            <path d="m8.5 12.2 2.4 2.4 4.6-4.9" />
          </svg>
          Pendientes
        </button>
        <button
          type="button"
          className={view === "finanzas" ? "act" : undefined}
          onClick={() => onChange("finanzas")}
        >
          <svg {...iconProps} aria-hidden="true">
            <path d="M4 6.5h14a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2z" />
            <path d="M4 10h16" />
            <circle cx="16.5" cy="14.5" r="1.1" fill="currentColor" stroke="none" />
          </svg>
          Finanzas
        </button>
      </nav>
      <p className="side-foot">cyttariah.com</p>
    </aside>
  );
}
