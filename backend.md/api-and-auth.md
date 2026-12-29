# API, sessions and security

## Layers (`backend/src/`)

- `routes/`: addresses, input validation with the shared Zod schemas, permissions
- `services/`: the business rules
- `storage/`: Prisma, conversion of rows to the shared types, uploaded files
- `email/`: templates and the outbox, see [email.md](./email.md)
- `jobs/scheduler.ts`: email delivery, expiry, reminders, exchange rates and clean-up
- `pages.ts`: the built site, with title, description and content per page, plus `robots.txt` and `sitemap.xml`
- `config/env.ts`: the only reader of `process.env`

## Endpoints

Errors have the form `{ error, code?, fields? }`.

| Endpoint | Who | Purpose |
| --- | --- | --- |
| `GET /api/health` | all | Checks the server and its database |
| `GET /api/site` | all | Public content, prices, currencies, exercises, quiz |
| `GET /api/auth` | all | The current account with its subscriptions and plans |
| `POST /api/auth/login`, `/logout` | all | Session |
| `POST /api/auth/forgot`, `/reset` | all | Password recovery by email |
| `POST /api/auth/password`, `/profile` | signed in | Own password and details |
| `POST /api/subscriptions` | all | Sign-up with quiz answers |
| `POST /api/subscriptions/renew` | client | Request a renewal |
| `POST /api/media/upload?kind=image` or `video` | signed in / admin | Uploads |
| `/api/admin/*` | admin | Site content, currencies, subscriptions, clients, weekly plans, emails |

The exact list is in `backend/src/routes/index.ts`.

## Security

- Passwords are hashed with bcrypt. Accounts made with a temporary password must replace it before anything else works.
- The session is a signed cookie that scripts cannot read. Changing a password ends every other session.
- Requests that change something are accepted only from the site's own pages.
- Sign-in, sign-up, password recovery and the API have rate limits. They need a correct `TRUST_PROXY`.
- Prices, quiz scores and levels are calculated on the server. What the browser sends is never trusted.
- Uploads are recognised by their content, not by their name, and are limited to 8 MB for photos and 300 MB for videos.
- The content security policy allows scripts and styles from the site only. Inline `style` attributes do not work; use Tailwind classes.
- Private coach notes never leave the admin endpoints.
