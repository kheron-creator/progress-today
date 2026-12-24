# Progress Today

Progress Pad and Memo Pad in one project, on one site, with one sign-in.

It is one Next.js + TypeScript app in `apps/progress-pad` (the folder keeps that name because Vercel points to it).

| Path | Pages | Code |
|---|---|---|
| `/progress-pad` | `app/progress-pad` | `components`, `lib`, `styles` |
| `/memo-pad` | `app/memo-pad` | `memo-pad` (see its [README](apps/progress-pad/memo-pad/README.md)) |

Shared code is in `packages/auth` (sign-in, "Remember me") and `packages/analytics` (Mixpanel events).

Both use the same Supabase project. The session is kept in cookies, so signing in once covers both. Memo Pad has no login screen of its own: it sends you to `/progress-pad/login?return=memo-pad`, which brings you back after you sign in.

In Progress Pad's code, write links without the `/progress-pad` in front (`/home`), and use `@/components/ui/link`, `@/lib/navigation` and `@/lib/redirect` instead of Next's own versions: they add it.

## Run locally

```bash
npm install
npm run dev
```

Open http://localhost:3000.

Environment variables live in `apps/progress-pad/.env.local` (see its `.env.example`). Memo Pad's server functions also need `ANTHROPIC_API_KEY`, `ELEVENLABS_API_KEY` and `YOUTUBE_API_KEY` there; without them those features answer "not configured".

```bash
npm run typecheck
npm run build
```

## Deploying (Vercel)

One Vercel project, with root directory `apps/progress-pad` and framework Next.js. The `production` branch is the live site; `staging` is the preview site. Set every variable from `.env.example` for both Production and Preview, using the matching Supabase branch for each.

In Supabase → Authentication → URL Configuration, add `https://<domain>/progress-pad/auth/callback` to the redirect URLs.
