# Database, deployment and backups

## Database

MySQL 8, described in `backend/prisma/schema.prisma`. Change the schema with a migration:

```bash
npm run db:migrate:dev --workspace=@el-masry/backend -- --name what_changed
```

Commit the new folder in `backend/prisma/migrations/`. The server applies it with `npm run db:migrate`.

## Deploy with Docker (recommended)

`docker-compose.yml` runs the site, MySQL and Caddy, which obtains the HTTPS certificate by itself. You need a server (2 GB of memory is comfortable) with Docker and ports 80 and 443 open.

1. Point the DNS `A` records of `your-domain.com` and `www.your-domain.com` at the server.
2. Put the code on the server and create `.env` there:

   ```bash
   DOMAIN=your-domain.com
   MYSQL_PASSWORD=     # openssl rand -hex 24
   JWT_SECRET=         # openssl rand -hex 48
   ADMIN_EMAIL=you@your-domain.com
   ADMIN_PASSWORD=     # temporary, replaced at the first sign-in
   ```

   Add the email settings from [email.md](./email.md).
3. Start it:

   ```bash
   docker compose up -d --build --wait
   ```

4. Open `https://your-domain.com/admin`, sign in and choose your own password. Then remove `ADMIN_PASSWORD` from `.env`.
5. In **Admin > Emails**, send a test message.

To update, get the new code and run the same `docker compose up` command. Database changes are applied at start.

## Deploy without Docker

Any platform that runs Node.js 20.19 or newer with a MySQL 8 database works, as long as it has a **persistent disk** for uploads.

- Build: `npm ci && npm run build`
- Start: `npm run db:migrate && npm start`
- Health check: `/api/health`
- Settings: all of `.env.example`, with `NODE_ENV=production`, `APP_URL=https://your-domain.com`, `HOST=0.0.0.0`, `UPLOAD_DIR` on the persistent disk and `TRUST_PROXY=1` behind one proxy

The proxy must pass on the original `Host` header and `X-Forwarded-For`, and accept uploads of 300 MB (in Nginx: `client_max_body_size 300m`). Set `TRUST_PROXY` to the real number of proxies: too low and all visitors share one rate limit, too high and visitors can evade it.

The server refuses to start in production with a missing or placeholder setting, and says which one.

## Backups

Two things need a backup: the database and the uploads. Run this daily with cron, from the project folder, and copy `backups/` to another machine:

```bash
mkdir -p backups && docker compose exec -T db sh -c 'exec mysqldump --single-transaction --no-tablespaces -u elmasry -p"$MYSQL_PASSWORD" elmasry_calisthenics' | gzip > backups/db-$(date +%F).sql.gz
```

```bash
docker compose exec -T app tar -czf - -C /data uploads > backups/uploads-$(date +%F).tar.gz
```

Restore:

```bash
gunzip -c backups/db-DATE.sql.gz | docker compose exec -T db sh -c 'exec mysql -u elmasry -p"$MYSQL_PASSWORD" elmasry_calisthenics'
```

```bash
docker compose exec -T app tar -xzf - -C /data < backups/uploads-DATE.tar.gz
```

Try a restore once before you need it.

## Clients from the old version

The previous version kept its accounts in `database.json`. To bring them over, after the first start:

```bash
docker compose cp /path/to/database.json app:/tmp/database.json
docker compose exec app node backend/dist/import-legacy.js /tmp/database.json
```

Without Docker: `npm run db:import-legacy -- /path/to/database.json`. Demo accounts are skipped, passwords keep working once and must then be replaced, and a second run changes nothing. Delete the file afterwards: it holds personal data.

## Checks on GitHub

`.github/workflows/ci.yml` runs the build and all tests on every push, and starts the Docker setup to check that it answers.
