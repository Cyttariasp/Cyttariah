import HeaderGreeting from "./components/HeaderGreeting.tsx";
import CardClock from "./components/CardClock.tsx";
import CardWeather from "./components/CardWeather.tsx";
import CardHermes from "./components/CardHermes.tsx";

export default function App() {
  return (
    <main>
      <HeaderGreeting />
      <div className="grid">
        <CardClock />
        <CardWeather />
        <CardHermes />
      </div>
    </main>
  );
}
