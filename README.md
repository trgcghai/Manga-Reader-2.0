# Manga Reader

A self-hosted web application for reading and managing a manga library with your own sources.

## Architecture

- **Frontend** — TanStack Start + Vite + React. Development uses Vite; production uses Nitro's Node server. The container listens on port `3000`.
- **Backend** — NestJS + TypeScript API, listening on the configured `PORT` (normally `3001`).

The backend connects to PostgreSQL, Redis, and S3-compatible object storage such as MinIO. These services are managed separately; neither Compose file starts them. The browser currently calls the backend directly using `VITE_API_URL`. A runtime API proxy has not been implemented.

## Prerequisites

- **Docker setup:** Docker Engine or Docker Desktop, with Docker Compose v2.
- **Manual setup:** Node.js 22.12+ (the Docker images use Node.js 24), npm, and access to PostgreSQL, Redis, and S3-compatible object storage.
- An existing storage bucket, credentials, and an access policy suitable for your deployment. Returned storage URLs must be reachable by the browser.

## Configuration

For Docker, create the root environment file:

```bash
cp .env.example .env
```

On PowerShell, use `Copy-Item .env.example .env`.

Fill in these backend settings:

| Variable                                                      | Purpose                                                                        |
| ------------------------------------------------------------- | ------------------------------------------------------------------------------ |
| `PORT`                                                        | Backend container listening port; keep `3001` with the supplied port mappings. |
| `FRONTEND_URL`                                                | Browser origin allowed by backend CORS, including scheme and port.             |
| `DB_HOST`, `DB_PORT`, `DB_USERNAME`, `DB_PASSWORD`, `DB_NAME` | PostgreSQL connection.                                                         |
| `REDIS_URL`                                                   | Redis connection URL.                                                          |
| `STORAGE_ENDPOINT`, `STORAGE_REGION`                          | S3-compatible endpoint and region.                                             |
| `STORAGE_ACCESS_KEY`, `STORAGE_SECRET_KEY`, `STORAGE_BUCKET`  | Storage credentials and bucket.                                                |
| `STORAGE_PUBLIC_URL`                                          | Browser-reachable storage base URL used for returned object URLs.              |

Container connection addresses must be reachable from inside Docker. `localhost` inside a container refers to that container, not your host machine. On Docker Desktop, host services can usually be reached using `host.docker.internal`.

Do not commit `.env` files or credentials.

### Frontend API URL: build time versus runtime

Chapter imports accept ZIP and CBZ archives up to 150 MiB. The importer stores their ordered images under the existing translation prefix and discards the archive. Set `VITE_MEDIA_BASE_URL` to the browser-reachable storage URL including its bucket (for example `http://localhost:9000/manga-pages`). Supply it in the frontend environment for development, as a Docker build argument for custom images, or as a repository Actions variable for published images.

The frontend reads `import.meta.env.VITE_API_URL`. Vite substitutes this value into browser JavaScript during the production build.

| Setup                    | Where to set `VITE_API_URL`                                    | When changes take effect                                            |
| ------------------------ | -------------------------------------------------------------- | ------------------------------------------------------------------- |
| Development Compose      | Add it to the root `.env`.                                     | Recreate the frontend development container.                        |
| Manual development/build | `frontend/.env.local`, or the environment of the Vite command. | Restart Vite or rebuild the production output.                      |
| Published GHCR image     | GitHub repository Actions variable `VITE_API_URL`.             | Build and publish a new image, then pull and recreate the frontend. |
| Custom Docker build      | Docker build argument `VITE_API_URL`.                          | Rebuild the image.                                                  |

**Setting `VITE_API_URL` in production Compose's runtime `.env` does not change a published image's API URL.** The URL is already embedded in its browser assets. Nitro does not currently provide runtime API configuration or proxy requests to the backend.

Use a URL reachable from the user's browser, such as `http://localhost:3001` for a browser on the Docker host, or `https://api.example.com` for a remote deployment. A Docker-only name such as `http://backend:3001` will not work in browser requests. When accessing from another device, `localhost` refers to that device.

## How to Run

### Development Docker Compose

[`docker-compose.yml`](docker-compose.yml) builds both services from local source using their Dockerfiles' `development` stages.

For a browser on the Docker host, add/set these values in the root `.env`:

```env
PORT=3001
FRONTEND_URL=http://localhost:4000
VITE_API_URL=http://localhost:4001
```

Start the services:

```bash
docker compose up --build -d
```

| Service           | Host URL                  | Port mapping       |
| ----------------- | ------------------------- | ------------------ |
| Frontend          | http://localhost:4000     | `4000:3000`        |
| Backend           | http://localhost:4001     | `4001:3001`        |
| API documentation | http://localhost:4001/api | Backend Swagger UI |

The containers run development watch commands, but source is **copied into the images**, with no source bind mounts. Host source edits require rebuilding the affected service:

```bash
docker compose up --build -d frontend
docker compose up --build -d backend
```

After changing only `.env`, recreate the affected container so it receives the new environment:

```bash
docker compose up -d --force-recreate frontend
```

### Production Docker Compose

[`docker-compose.production.yml`](docker-compose.production.yml) runs prebuilt images:

- `ghcr.io/traich-selfhost/manga-reader-backend:latest`
- `ghcr.io/traich-selfhost/manga-reader-frontend:latest`

It has **no local build configuration**. Adding `--build` does not rebuild these images from your checkout.

Configure backend connections in the root `.env`. For a local production deployment, use `PORT=3001` and `FRONTEND_URL=http://localhost:3000`. The frontend image must have been built with `VITE_API_URL=http://localhost:3001` for that browser location.

Pull published images and start the stack:

```bash
docker compose -f docker-compose.production.yml pull
docker compose -f docker-compose.production.yml up -d
```

| Service           | Host URL                  | Port mapping       |
| ----------------- | ------------------------- | ------------------ |
| Frontend          | http://localhost:3000     | `3000:3000`        |
| Backend           | http://localhost:3001     | `3001:3001`        |
| API documentation | http://localhost:3001/api | Backend Swagger UI |

Ports are specified directly in the Compose files. `FRONTEND_PORT` and `BACKEND_PORT` environment variables are not currently supported; edit the mappings to change host ports. The frontend runtime explicitly uses `NITRO_HOST=0.0.0.0` and `NITRO_PORT=3000`.

To update only the frontend after publishing a fix:

```bash
docker compose -f docker-compose.production.yml pull frontend
docker compose -f docker-compose.production.yml up -d --no-deps --force-recreate frontend
```

A container already running an old image does not update when a new `latest` image is published. Pull and recreate it. Both services use `restart: "on-failure:3"`, which retries nonzero exits up to three times; a normal exit with code `0` does not trigger retries. Frontend depends on backend startup, but Compose does not wait for backend health.

Inspect startup failures with:

```bash
docker compose -f docker-compose.production.yml ps -a
docker compose -f docker-compose.production.yml logs --tail 100 frontend backend
```

### GitHub Actions and published images

[Trivy image scans](.github/workflows/trivy.yml) build and scan the backend and frontend in parallel on pull requests to any branch and on manual runs. HIGH or CRITICAL findings fail the affected scan.

On pushes to `main`, [Publish images to GHCR](.github/workflows/publish-images.yml) builds, scans, and pushes each passing image under its commit SHA in parallel. Once both pushes succeed, it updates both `latest` tags. Successful publication triggers [production deployment](.github/workflows/deploy-production.yml). Images pass directly from the build runners to GHCR.

Before building the frontend in GitHub Actions:

1. Open the repository's **Settings → Secrets and variables → Actions → Variables**.
2. Create a **repository variable** named `VITE_API_URL` with the browser-reachable backend URL. This is public frontend configuration, not a secret.
3. Run the workflow with that value. The workflow passes it as a Docker build argument before `npm run build`; a missing/empty variable fails the build.
4. After publication succeeds, pull and recreate the frontend on your deployment machine.

Changing the GitHub variable alone does not rebuild an image. Changing the deployment machine's `.env` does not change the GitHub variable. If you fork the repository and publish your own images, also update the GHCR image names in the workflow and production Compose file.

For a custom local production image, supply the same build argument explicitly:

```bash
docker build --target runtime --build-arg VITE_API_URL=http://localhost:3001 -t manga-reader-frontend:local ./frontend
```

This creates an image only. To run it through production Compose, use a Compose override pointing the frontend service at `manga-reader-frontend:local`; the supplied production file continues to reference GHCR.

### Manual Setup

Start PostgreSQL, Redis, and your object storage separately. Manual commands below run from each package directory, so use package-local environment files rather than assuming the root Compose `.env` will be loaded.

#### Backend

Copy the root `.env.example` to `backend/.env`, then fill in the connection settings. Use `PORT=3001` and `FRONTEND_URL=http://localhost:3000` for the default manual frontend.

```bash
cd backend
npm ci
npm run start:dev
```

The API is available at http://localhost:3001 and Swagger at http://localhost:3001/api.

For a compiled backend:

```bash
npm run build
npm run start:prod
```

#### Frontend

Create `frontend/.env.local`:

```env
VITE_API_URL=http://localhost:3001
```

In a separate terminal:

```bash
cd frontend
npm ci
npm run dev
```

Open http://localhost:3000. Restart Vite after changing `.env.local`.

For a production frontend, set `VITE_API_URL` before building:

```bash
npm run build
npm start
```

Nitro's executable server is `.output/server/index.mjs`; `.output/public` contains the browser assets. `npm start` does not rebuild the application or substitute a new API URL. Set `NITRO_PORT` and `NITRO_HOST` in the process environment to override the manual production listener.

## Available Scripts

Run scripts from the relevant package directory. The package manifests are the source of truth: [backend](backend/package.json), [frontend](frontend/package.json).

### Backend

| Script                | Description                                     |
| --------------------- | ----------------------------------------------- |
| `npm start`           | Start NestJS.                                   |
| `npm run start:dev`   | Start with watch mode.                          |
| `npm run start:debug` | Start with debugger and watch mode.             |
| `npm run build`       | Compile to `dist/`.                             |
| `npm run start:prod`  | Run the compiled backend with `node dist/main`. |
| `npm test`            | Run Jest tests.                                 |
| `npm run test:watch`  | Run Jest in watch mode.                         |
| `npm run test:cov`    | Run tests with coverage.                        |
| `npm run test:e2e`    | Run end-to-end tests serially.                  |
| `npm run lint`        | Lint and fix source and test files.             |
| `npm run format`      | Format source and test files with Prettier.     |

### Frontend

| Script                    | Description                                                         |
| ------------------------- | ------------------------------------------------------------------- |
| `npm run dev`             | Start Vite on port `3000`.                                          |
| `npm run build`           | Build browser assets and the Nitro production server in `.output/`. |
| `npm start`               | Run the built Nitro server.                                         |
| `npm run preview`         | Preview the production build with Vite.                             |
| `npm run generate-routes` | Regenerate `src/routeTree.gen.ts`; do not edit it manually.         |
| `npm test`                | Run Vitest tests once.                                              |
| `npm run lint`            | Run ESLint.                                                         |
| `npm run format`          | Format with Prettier and apply ESLint fixes.                        |
