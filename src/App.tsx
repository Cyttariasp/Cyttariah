import { useState } from "react";
import Scene from "./components/Scene.tsx";
import Sidebar from "./components/Sidebar.tsx";
import type { View } from "./components/Sidebar.tsx";
import HeaderGreeting from "./components/HeaderGreeting.tsx";
import CardClock from "./components/CardClock.tsx";
import CardWeather from "./components/CardWeather.tsx";
import CardHabits from "./components/CardHabits.tsx";
import CardHermes from "./components/CardHermes.tsx";

export default function App() {
  const [view, setView] = useState<View>("inicio");

  return (
    <>
      <Scene />
      <div className="app">
        <Sidebar view={view} onChange={setView} />
        <main className="content">
          <HeaderGreeting />
          {view === "inicio" && (
            <div className="grid">
              <CardClock />
              <CardWeather />
              <CardHabits />
              <CardHermes />
            </div>
          )}
          {view === "pendientes" && <CardHermes section="pendientes" />}
          {view === "finanzas" && <CardHermes section="finanzas" />}
        </main>
      </div>
    </>
  );
}
