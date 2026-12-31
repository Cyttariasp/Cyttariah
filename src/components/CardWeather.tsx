import { useEffect, useState } from "react";

const API =
  "https://api.open-meteo.com/v1/forecast?latitude=-33.4489&longitude=-70.6693&current=temperature_2m,apparent_temperature,weather_code&timezone=America%2FSantiago";

const CODES: Record<number, string> = {
  0: "despejado",
  1: "casi despejado",
  2: "parcialmente nublado",
  3: "nublado",
  45: "niebla",
  48: "niebla",
  51: "llovizna",
  53: "llovizna",
  55: "llovizna",
  56: "llovizna helada",
  57: "llovizna helada",
  61: "lluvia débil",
  63: "lluvia",
  65: "lluvia fuerte",
  66: "lluvia helada",
  67: "lluvia helada",
  71: "nieve",
  73: "nieve",
  75: "nieve",
  77: "nieve",
  80: "chubascos",
  81: "chubascos",
  82: "chubascos fuertes",
  85: "chubascos de nieve",
  86: "chubascos de nieve",
  95: "tormenta",
  96: "tormenta con granizo",
  99: "tormenta con granizo",
};

type Current = {
  temperature_2m: number;
  apparent_temperature: number;
  weather_code: number;
};

type WeatherState = { temp: string; desc: string; meta: string };

export default function CardWeather() {
  const [wx, setWx] = useState<WeatherState>({
    temp: "--°",
    desc: "cargando…",
    meta: "",
  });

  useEffect(() => {
    let alive = true;

    async function load() {
      try {
        const res = await fetch(API);
        if (!res.ok) throw new Error(String(res.status));
        const data = (await res.json()) as { current: Current };
        if (!alive) return;
        const c = data.current;
        const hhmm = new Date().toLocaleTimeString("es-CL", {
          hour: "2-digit",
          minute: "2-digit",
          timeZone: "America/Santiago",
        });
        setWx({
          temp: `${Math.round(c.temperature_2m)}°`,
          desc: CODES[c.weather_code] ?? "",
          meta: `sensación ${Math.round(c.apparent_temperature)}° · ${hhmm}`,
        });
      } catch {
        if (alive) setWx((prev) => ({ ...prev, desc: "sin datos ahora" }));
      }
    }

    load();
    const id = setInterval(load, 600000);
    return () => {
      alive = false;
      clearInterval(id);
    };
  }, []);

  return (
    <section className="card secondary" aria-label="Clima actual en Santiago">
      <p className="sub">Santiago · ahora</p>
      <div className="wx">
        <span className="temp">{wx.temp}</span>
        <span className="desc">{wx.desc}</span>
      </div>
      <p className="meta">{wx.meta}</p>
    </section>
  );
}
