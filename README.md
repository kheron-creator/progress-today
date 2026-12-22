# Progress Today

Progress Pad and Memo Pad in one project, on one site, with one sign-in.

| Path | App | Built with |
|---|---|---|
| `/progress-pad` | `apps/progress-pad` | Next.js + TypeScript |
| `/memo-pad` | `apps/memo-pad` | Next.js + TypeScript |
| — | `packages/auth` | Shared sign-in (Supabase session cookies, "Remember me") |

Both apps use the same Supabase project. The session is kept in cookies on the same origin, so signing in once covers both. Memo Pad has no login screen of its own: it sends you to `/progress-pad/login?return=memo-pad`, which brings you back after you sign in.

## Run locally

```bash
npm install
npm run dev
```

Open http://localhost:3000. Progress Pad serves `/progress-pad` and passes `/memo-pad` through to Memo Pad's own server on port 5173.

Environment variables live in `apps/progress-pad/.env.local` (see its `.env.example`); Memo Pad reads the same file. Memo Pad's server functions (`app/api/`) also need `ANTHROPIC_API_KEY`, `ELEVENLABS_API_KEY` and `YOUTUBE_API_KEY` there; without them those features answer "not configured".

```bash
npm run typecheck
npm run build
```

## Deploying (Vercel)

Two Vercel projects, one domain (Next.js multi-zones):

1. **memo-pad**: root directory `apps/memo-pad`, framework Next.js. Set the Supabase variables, the Mixpanel token and the API keys above.
2. **progress-pad**: root directory `apps/progress-pad`, framework Next.js. Set the Supabase variables and `MEMO_PAD_ORIGIN` to the memo-pad project's URL. Attach the custom domain here.

In Supabase → Authentication → URL Configuration, add `https://<domain>/progress-pad/auth/callback` to the redirect URLs.
