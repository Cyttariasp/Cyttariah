# cyttariah.com

Sitio estático de **cyttariah.com**, servido con Cloudflare Pages.

- `index.html` — página actual ("cyttaria — Sitio en construcción"), autocontenida (HTML+CSS, sin dependencias).
- Hosting: proyecto `cyttariah` en Cloudflare Pages (`cyttariah.pages.dev`), con los dominios `cyttariah.com` y `www.cyttariah.com`.
- DNS: CNAME de apex y `www` a `cyttariah.pages.dev` (proxied). El correo del dominio vive en iCloud (MX/SPF/DKIM) y no depende de este repo.

## Deploy

Manual (desde una copia local del repo):

```bash
npx wrangler pages deploy . --project-name=cyttariah --branch=main
```

requiere `CLOUDFLARE_API_TOKEN` y `CLOUDFLARE_ACCOUNT_ID` en el entorno.

## Editar

Todo el sitio es un solo archivo: edita `index.html` y despliega (o conecta Cloudflare Pages a este repo para deploy automático en cada push).

