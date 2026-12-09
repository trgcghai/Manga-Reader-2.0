# Health page

Run from the repository root:

```sh
docker compose -f docker-compose.production.yml up -d --build health-page
```

Open `http://localhost:4002`. The static page checks `/health` immediately, every
30 seconds, and on manual refresh. Nginx proxies requests to
`https://api.manga.cachy.home.arpa/health` so browser CORS configuration is not needed.
Set `HEALTH_API_ORIGIN` in the root `.env` to override the upstream scheme and host
(no trailing slash), then recreate the container. The Docker host must be able to
resolve and reach that hostname. For HTTPS with a private CA, mount your CA bundle
at `/etc/ssl/certs/ca-certificates.crt`; TLS verification remains enabled.

The API stops at its first failing dependency. Missing dependency results appear
as Unknown, not as healthy. Network errors, invalid responses, and a ten-second
timeout clear previous results. This page reports current checks, not historical
uptime. The container healthcheck checks the static server independently of API health.

No build tools, JavaScript dependencies, external fonts, or CDN assets are required.
