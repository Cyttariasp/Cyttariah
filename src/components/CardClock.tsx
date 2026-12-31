import { useEffect, useState } from "react";

const TZ = "America/Santiago";
const timeFmt = new Intl.DateTimeFormat("es-CL", {
  timeZone: TZ,
  hour: "2-digit",
  minute: "2-digit",
  second: "2-digit",
  hour12: false,
});
const dateFmt = new Intl.DateTimeFormat("es-CL", {
  timeZone: TZ,
  weekday: "short",
  day: "numeric",
  month: "short",
});

export default function CardClock() {
  const [now, setNow] = useState(() => new Date());

  useEffect(() => {
    const id = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(id);
  }, []);

  return (
    <section className="card">
      <h1><span className="brand">cyttaria</span></h1>
      <p className="sub">Sitio en construcción</p>
      <p className="note">
        En proceso<span className="dot"></span>
      </p>
      <div className="widget" aria-label="Hora actual en Santiago de Chile">
        <span className="pulse" aria-hidden="true"></span>
        <span className="place">Santiago</span>
        <span className="time">{timeFmt.format(now)}</span>
        <span className="today">{dateFmt.format(now)}</span>
      </div>
    </section>
  );
}
