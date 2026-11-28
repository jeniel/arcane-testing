# My Personal Digital Hub — self-hosted

A complete personal hub: a public website (profile, resume, skills, projects, hobbies, writing, achievements, contact) and a private admin dashboard, running as one Docker Compose stack on your own Ubuntu server. No Base44 authentication, database, storage or hosting is used at runtime.

The Base44 app in the parent folder is untouched and still runs independently.

## Architecture

```
Browser ── HTTPS ──> Nginx Proxy Manager ── HTTP ──> personal-hub (container)
                                                        │  Express serves /api, /files and the built SPA
                                                        │
                                                        └──> personal-hub-db (PostgreSQL, internal network only)

volumes:  personal_hub_files -> /data/public  (images, permanent URLs)
                              /data/private  (documents, signed links only)
          personal_hub_db    -> /var/lib/postgresql/data
```

One container serves everything: the Express API, the signed private file links, and the built React app. PostgreSQL is a second container on the same Compose network with no published port.

Source layout:

```
standalone/
  Dockerfile                multi-stage build (web → server → prod deps → runtime)
  docker-compose.yml        the stack Arcane deploys
  .env.example              copy to .env and fill in
  .dockerignore             keeps node_modules, dist and .env out of the image
  entrypoint.sh             migrate → seed → start (idempotent, safe on restart)
  server/
    prisma/schema.prisma    15 models
    prisma/migrations/      versioned SQL, applied with `prisma migrate deploy`
    src/                    Express app (see src/index.ts for routes)
  web/
    src/                    React + TypeScript app
```

## Requirements

- Ubuntu Server with Docker Engine and the Docker Compose plugin.
- Arcane running on the same host (or pointed at it).
- About 1 GB of disk for the images, plus your uploads.

Node.js and npm are **not** required on the host. Everything is built inside the image.

## Deploy with Arcane

1. **Prepare the project folder.** Arcane treats every folder inside its projects directory (default `/opt/stacks`) as a stack.

   ```bash
   sudo mkdir -p /opt/stacks/personal-hub
   # copy the contents of standalone/ into that folder
   sudo cp -r standalone/. /opt/stacks/personal-hub/
   ```

2. **Create the environment file.**

   ```bash
   cd /opt/stacks/personal-hub
   sudo cp .env.example .env
   sudo nano .env
   ```

   At minimum set `POSTGRES_PASSWORD`, `DATABASE_URL` (same password, host `personal-hub-db`), `SESSION_SECRET`, `APP_URL`, `ADMIN_EMAIL` and `ADMIN_PASSWORD`. Generate secrets with `openssl rand -hex 32`.

3. **Deploy in Arcane.** Open Arcane, go to the stacks view (labelled *Stacks*, *Compose* or *Projects* depending on version), find `personal-hub`, and press **Deploy** (or **Start**). Arcane builds the image from the Dockerfile and starts both containers.

   If you prefer to create the stack from the UI instead of a folder, create a new stack named `personal-hub`, paste the contents of `docker-compose.yml`, and add the same variables in the stack's environment editor.

4. **Watch the first build.** The first build compiles the frontend and backend and takes a few minutes.

   ```bash
   docker logs -f personal-hub
   ```

   You should see `Applying database migrations...`, then the seed lines, then `My Personal Digital Hub API listening on :3000`.

5. **Check it.** Open `http://<server-ip>:3000` (or your domain once Nginx Proxy Manager is configured) and sign in with `ADMIN_EMAIL` / `ADMIN_PASSWORD`.

Arcane can also pull updates, restart, stop, inspect logs and open a container shell for both services.

## Environment variables

| Variable | Required | Purpose |
| --- | --- | --- |
| `POSTGRES_DB` | yes | Database name created by the Postgres image |
| `POSTGRES_USER` | yes | Database user |
| `POSTGRES_PASSWORD` | yes | Database password |
| `DATABASE_URL` | yes | `postgresql://USER:PASSWORD@personal-hub-db:5432/DB?schema=public` — the host **must** be `personal-hub-db` |
| `SESSION_SECRET` | yes | Signs session cookies and private file links. Changing it signs everyone out |
| `ADMIN_EMAIL` | yes | First administrator, created on first boot if missing |
| `ADMIN_PASSWORD` | yes | Password for that administrator |
| `APP_PORT` | no (3000) | Port published on the host |
| `NODE_ENV` | no (`production`) | Keep `production` |
| `APP_URL` | yes | Public address, e.g. `https://hub.example.com`. Used in emails and to mark the session cookie secure |
| `PUBLIC_BASE_URL` | no | Prefix for uploaded media. Empty means `${APP_URL}/files/public` |
| `MAX_UPLOAD_MB` | no (25) | Upload limit, clamped to 1–200 |
| `REQUIRE_EMAIL_VERIFICATION` | no (`false`) | `true` needs working SMTP |
| `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASSWORD`, `MAIL_FROM` | no | Verification and reset mail. Without SMTP those links are written to the container log |
| `TZ` | no (`UTC`) | Container timezone |

Nothing is hardcoded in the Dockerfile or the compose file: both read these values at deploy time.

## Persistent volumes

Two named volumes, both created by Compose and reused on every redeploy:

| Volume | Mounted at | Holds |
| --- | --- | --- |
| `personal_hub_files` | `/data` in `personal-hub` | `/data/public` (images served at `/files/public/...`) and `/data/private` (documents, reachable only through one-hour signed links) |
| `personal_hub_db` | `/var/lib/postgresql/data` in `personal-hub-db` | All database data |

The volume names are fixed in the compose file, so they are the same whichever project name Arcane assigns. Nothing persistent is written inside the container filesystem: rebuilding or replacing the container never loses data.

The entrypoint repairs ownership of `/data` automatically if the volume was created by an older, root-run container, then runs the Node process as the unprivileged `node` user.

## Nginx Proxy Manager

1. In NPM: **Hosts → Proxy Hosts → Add Proxy Host**.
2. **Domain Names:** `hub.example.com`.
3. **Scheme:** `http`, **Forward Hostname:** the server IP (or `personal-hub` if NPM shares a Docker network with this stack), **Forward Port:** the value of `APP_PORT` (3000 by default).
4. Enable **Block Common Exploits**. Websockets are not required.
5. **SSL** tab: request a new Let's Encrypt certificate, enable **Force SSL** and **HTTP/2**.
6. Set `APP_URL=https://hub.example.com` in `.env` and redeploy, so reset and verification links point at the domain.

To keep the app port off the public interface while NPM runs on the same host, change the compose port mapping to `"127.0.0.1:${APP_PORT:-3000}:3000"`. If NPM runs in a container, either forward to the host IP or attach both stacks to a shared external network.

## Updating the application

```bash
cd /opt/stacks/personal-hub
# replace the files with the new version (git pull, rsync, or Arcane's git integration)
docker compose up -d --build
```

Or in Arcane: **Pull & Redeploy** / **Rebuild**. New migrations are applied automatically on start; existing data is kept.

## Backup and restore: PostgreSQL

Backup:

```bash
docker exec personal-hub-db pg_dump -U hub -d hub -Fc -f /tmp/hub.dump
docker cp personal-hub-db:/tmp/hub.dump ./hub-$(date +%F).dump
```

Restore (replaces the current data):

```bash
docker compose stop personal-hub
docker cp ./hub-2026-01-01.dump personal-hub-db:/tmp/hub.dump
docker exec personal-hub-db pg_restore -U hub -d hub --clean --if-exists /tmp/hub.dump
docker compose start personal-hub
```

Replace `hub` with your `POSTGRES_DB` / `POSTGRES_USER` values.

The app also has **Dashboard → Backup**: JSON export of every record, a ZIP with media, and a restore that replaces the collections contained in the file inside a single transaction.

## Backup and restore: uploaded files

Backup:

```bash
docker run --rm -v personal_hub_files:/data -v "$PWD":/backup alpine \
  tar czf /backup/files-$(date +%F).tar.gz -C /data .
```

Restore (replaces the current files):

```bash
docker compose stop personal-hub
docker run --rm -v personal_hub_files:/data -v "$PWD":/backup alpine \
  sh -c "rm -rf /data/* && tar xzf /backup/files-2026-01-01.tar.gz -C /data"
docker compose start personal-hub
```

Back up the database and the files together, otherwise records point at files that no longer exist.

## Logs and troubleshooting

```bash
docker compose ps                      # state and health of both services
docker logs -f personal-hub            # application log
docker logs personal-hub-db            # database log
docker exec personal-hub sh -c 'ls -la /data/public | head'
curl -fsS http://localhost:3000/health # {"ok":true,...}
docker exec -it personal-hub-db psql -U hub -d hub   # SQL shell
```

| Symptom | Cause and fix |
| --- | --- |
| Container restarts immediately, log says `SESSION_SECRET must be set` | `.env` is missing or was not picked up by the stack; set the variable and redeploy |
| `P1001: Can't reach database server` | `DATABASE_URL` points at the wrong host; it must be `personal-hub-db` |
| `relation "..." does not exist` | Migrations did not run; check the log above `Starting the application...` |
| `502 Bad Gateway` from NPM | Wrong forward port or hostname, or `APP_PORT` was changed without updating NPM |
| Uploads fail with `EACCES` | Volume ownership; the entrypoint repairs it on start, so restart the container |
| Password reset link points at `localhost` | `APP_URL` is not set to the public domain |
| Health stays `starting` | Postgres is still initialising on a fresh volume; wait, then check `docker logs personal-hub-db` |

## Redeploying without losing data

Safe in every order:

- `docker compose restart` — restarts containers, keeps both volumes.
- `docker compose up -d --build` — rebuilds the image, recreates containers, keeps both volumes.
- Arcane **Stop → Deploy**, or **Rebuild** — same as above.
- Deleting the stack **without** the "remove volumes" option — data survives; deploy again and it is picked up.

Never run `docker compose down -v` or delete the volumes unless you intend to erase the site and its uploads.

## Local development (without Docker)

```bash
# database
docker run --name hub-db -e POSTGRES_PASSWORD=dev -e POSTGRES_USER=hub -e POSTGRES_DB=hub -p 5432:5432 -d postgres:16-alpine

# api
cd server
npm install
cp ../.env.example .env      # point DATABASE_URL at localhost, set DATA_DIR=./data
./node_modules/.bin/prisma migrate deploy
npm run seed
npm run dev                  # http://localhost:3000

# web
cd ../web
npm install
npm run dev                  # http://localhost:5173, proxies /api and /files to :3000
```

## Notes and limits

- The article editor is a plain HTML/textarea editor; the Base44 version used a rich text editor.
- Google sign-in and TOTP MFA are not implemented. Email/password with verification and reset is.
- Rate limiting on sign-in, registration and password reset is in memory, so it resets when the container restarts and is per instance.
- Storage is local disk inside the named volume, so the stack runs as a single application instance.
- No `package-lock.json` is committed; the image runs `npm install`. Committing a lockfile later and switching the Dockerfile to `npm ci` makes builds reproducible.
