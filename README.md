# EL Masry Calisthenics

The website of an online calisthenics coaching business, in Arabic (right to left, the default) and English: public pages, a level quiz with sign-up, prices in 22 currencies, a client area with weekly plans, an admin dashboard and automatic email.

**Going live?** Follow [backend.md/storage-and-deployment.md](./backend.md/storage-and-deployment.md), then [backend.md/email.md](./backend.md/email.md).

## Technology

- **Frontend** (`frontend/`): React 18, TypeScript, Vite, Tailwind CSS
- **Backend** (`backend/`): Node.js 20.19 or newer, Express, Prisma. It also serves the built frontend
- **Database**: MySQL 8 (not MariaDB)
- **Shared** (`shared/`): types, validation (Zod), price and quiz calculations, page titles
- **Tests**: Node's test runner, Playwright and axe (`e2e/`)

## Run it on your computer

You need Node.js and a MySQL 8 database.

```bash
npm install
cp .env.example .env
```

Fill in `DATABASE_URL`, `JWT_SECRET`, `ADMIN_EMAIL` and `ADMIN_PASSWORD` in `.env`, then:

```bash
npm run db:migrate
npm run db:seed
npm run dev
```

The site opens on <http://localhost:3000>. The dashboard is at `/admin`; the first sign-in asks for a new password.

## Commands

| Command | What it does |
| --- | --- |
| `npm run dev` | Site and API with live reload |
| `npm run build`, `npm start` | Production build, and the server that runs it |
| `npm run lint` | Type checks |
| `npm run test:unit` | Calculations and helpers |
| `npm run test:api` | API against a real MySQL database and a local mail server |
| `npm run test:e2e` | Every page and workflow in a browser, against the production build |
| `npm run db:migrate` | Applies database changes |
| `npm run db:seed` | Creates the site content and first admin, only where missing |
| `npm run db:import-legacy -- file.json` | Brings client accounts over from the old `database.json` |

The API and browser tests **erase** the databases they use. Those are `elmasry_test` and `elmasry_e2e_test` on this computer, or the ones in `TEST_DATABASE_URL` and `E2E_DATABASE_URL`. Both refuse a database without "test" in its name.

## Documentation

- [API, sessions and security](./backend.md/api-and-auth.md)
- [Database, deployment and backups](./backend.md/storage-and-deployment.md)
- [Automatic email](./backend.md/email.md)
- [Frontend structure](./frontend.md/components.md)
- [Pages, languages and theme](./frontend.md/routing-i18n-theming.md)
- [Prices and quiz scoring](./random.md/shared-pricing-and-quiz.md)
