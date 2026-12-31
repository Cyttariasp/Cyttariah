// Fondo escénico: cielo nocturno con aurora, estrellas y montañas (SVG, sin imágenes externas).
const stars = Array.from({ length: 80 }, (_, i) => ({
  x: (i * 197.3) % 1440,
  y: (i * 73.1) % 430,
  r: 0.45 + (((i * 37) % 10) / 10) * 0.9,
  o: 0.18 + (((i * 53) % 10) / 10) * 0.55,
}));

export default function Scene() {
  return (
    <div className="scene" aria-hidden="true">
      <svg viewBox="0 0 1440 900" preserveAspectRatio="xMidYMid slice">
        <defs>
          <linearGradient id="sky" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#081527" />
            <stop offset="0.55" stopColor="#061120" />
            <stop offset="1" stopColor="#03070f" />
          </linearGradient>
          <filter id="aurora" x="-40%" y="-40%" width="180%" height="180%">
            <feGaussianBlur stdDeviation="80" />
          </filter>
        </defs>

        <rect width="1440" height="900" fill="url(#sky)" />

        <g filter="url(#aurora)">
          <ellipse cx="330" cy="250" rx="420" ry="150" fill="#38bdf8" opacity="0.30" />
          <ellipse cx="1080" cy="170" rx="380" ry="130" fill="#a78bfa" opacity="0.22" />
          <ellipse cx="760" cy="440" rx="520" ry="120" fill="#34d399" opacity="0.09" />
        </g>

        <g fill="#ffffff">
          {stars.map((s, i) => (
            <circle key={i} cx={s.x} cy={s.y} r={s.r} opacity={s.o} />
          ))}
        </g>

        <polygon
          points="0,620 140,520 260,585 380,470 520,600 640,505 760,610 900,500 1040,590 1180,480 1320,580 1440,520 1440,900 0,900"
          fill="#0c1c30"
        />
        <polygon
          points="0,700 160,620 300,690 460,575 620,700 780,610 940,710 1100,600 1260,690 1440,610 1440,900 0,900"
          fill="#091627"
        />
        <polygon
          points="0,790 200,710 420,800 640,700 860,810 1080,720 1300,800 1440,740 1440,900 0,900"
          fill="#050b15"
        />
      </svg>
    </div>
  );
}
