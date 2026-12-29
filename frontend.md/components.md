# Frontend structure (`frontend/src/`)

- `App.tsx`: routes, page titles, error screen. The client area and the dashboard load only when opened
- `context/AppContext.tsx`: language, currency, site content and the quiz window
- `lib/`: `api.ts` (every request and its error messages), `useSession.ts`, `format.ts`, `images.ts` (shrinks photos before upload)
- `components/ui/`: form fields, buttons, dialog, video player
- `components/layout/`: navigation, footer, currency menu
- `components/home/`, `pricing/`, `exercises/`, `quiz/`: the public site
- `components/account/`: sign-in, password and profile forms, shared by clients and admins
- `components/client/`: weekly plan, subscription and renewal, coach
- `pages/admin/`: one file per dashboard tab; `admin.tsx` holds the shared parts, including the editor for lists

Production pages arrive with the site content embedded, so the first view needs no request.
