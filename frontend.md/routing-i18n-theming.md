# Pages, languages and theme

## Pages

| Address | Page |
| --- | --- |
| `/`, `/pricing`, `/exercises` | Public site |
| `/client` (`/login` leads here) | Client area. `?tab=` schedule, library, subscription, profile, coach |
| `/admin` | Dashboard. `?tab=` overview, subscriptions, plans, exercises, pricing, content, quiz, emails, account |
| `/forgot-password`, `/reset-password` | Password recovery |
| anything else | "Not found" page with status 404 |

Titles and descriptions are in `shared/pages`, used by both the server and the browser.

## Languages

Arabic is the default. The choice is kept in the browser and sets `lang` and `dir` on the page. Content from the database has `...Ar` and `...En` fields. Use logical classes (`ps-4`, `text-start`, `start-3`) so that layouts work in both directions.

## Theme

Colors are in `frontend/tailwind.config.ts`. `brand-blue` is for lines, icons and large text on dark; use `blue-600` behind white text and `blue-700` for text on light, which meet the WCAG AA contrast that the browser tests check. Fonts are served by the site itself.
