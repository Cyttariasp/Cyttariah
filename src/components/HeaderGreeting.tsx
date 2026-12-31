import { useEffect, useState } from "react";

const TZ = "America/Santiago";
const hourFmt = new Intl.DateTimeFormat("es-CL", {
  timeZone: TZ,
  hour: "2-digit",
  hour12: false,
});
const dateFmt = new Intl.DateTimeFormat("es-CL", {
  timeZone: TZ,
  weekday: "long",
  day: "numeric",
  month: "long",
});

function greetingFor(hour: number): string {
  if (hour < 6) return "Buenas noches";
  if (hour < 12) return "Buenos días";
  if (hour < 20) return "Buenas tardes";
  return "Buenas noches";
}

export default function HeaderGreeting() {
  const [now, setNow] = useState(() => new Date());

  useEffect(() => {
    const id = setInterval(() => setNow(new Date()), 60000);
    return () => clearInterval(id);
  }, []);

  const hour = Number(hourFmt.format(now));

  return (
    <header className="greet">
      <p className="hello">{greetingFor(hour)}</p>
      <p className="date">{dateFmt.format(now)}</p>
    </header>
  );
}
