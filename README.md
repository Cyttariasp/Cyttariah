# cyttariah.com

Sitio estático de **cyttariah.com**, servido con Cloudflare Pages.

- `index.html` — página actual ("cyttaria — Sitio en construcción"), autocontenida (HTML+CSS, sin dependencias).
- Hosting: proyecto `cyttariah-git` en Cloudflare Pages (`cyttariah-git.pages.dev`), conectado a este repo de GitHub (Git integration), con los dominios `cyttariah.com` y `www.cyttariah.com`.
- DNS: CNAME de apex y `www` a `cyttariah-git.pages.dev` (proxied). El correo del dominio vive en iCloud (MX/SPF/DKIM) y no depende de este repo.

## Deploy

Automático: cada push a `main` dispara un build y deploy en Cloudflare Pages.

## Editar

Todo el sitio es un solo archivo: edita `index.html`, haz commit y push a `main`; en ~30 s el cambio queda publicado en https://cyttariah.com.
