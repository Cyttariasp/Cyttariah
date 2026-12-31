# cyttariah.com

Sitio de **cyttariah.com**, servido con Cloudflare Pages (proyecto `cyttariah-git`, conectado a este repo).

## Stack

- **Vite + React 19 + TypeScript** — app estática de una página; cada tarjeta es un componente en `src/components/`.
- **CSS propio** en `src/styles.css` (estética glass teal/navy, variables y media queries a mano).
- Sin backend: los datos dinámicos se piden directo desde el navegador (p. ej. clima vía Open-Meteo).

## Estructura

- `index.html` — entrada de Vite.
- `src/main.tsx` — monta React en `#root`.
- `src/App.tsx` — composición de las tarjetas.
- `src/components/CardClock.tsx` — tarjeta principal con reloj en vivo (`America/Santiago`).
- `src/components/CardWeather.tsx` — clima actual en Santiago (Open-Meteo, refresca cada 10 min).
- `src/styles.css` — todos los estilos.

## Desarrollo

```bash
npm install
npm run dev      # servidor local
npm run build    # tsc --noEmit && vite build -> dist/
npm run preview  # sirve dist/
```

Requiere Node 20.19+ (recomendado 22+).

## Deploy

Automático: cada push a `main` dispara `npm run build` en Cloudflare Pages y publica `dist/`.
Las ramas distintas de `main` generan un **preview** con URL propia (`<hash>.cyttariah-git.pages.dev`), sin tocar producción.

Dominios: `cyttariah.com` y `www.cyttariah.com` (CNAME a `cyttariah-git.pages.dev`). El correo del dominio vive en iCloud (MX/SPF/DKIM) y no depende de este repo.
