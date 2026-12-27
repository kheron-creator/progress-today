import { NextResponse } from "next/server";

import { MEMO_AUTH, safeMemoNext, withMemoNext } from "@/lib/auth/memo-next";
import { createClient } from "@/lib/supabase/server";

// Google sign-in, "confirm your email" and "reset your password" links all come back here.
export async function GET(request: Request) {
  const { searchParams, origin } = new URL(request.url);
  const code = searchParams.get("code");
  // links sent before sign-up moved into MemoPad said next=/reset-password
  const wanted = searchParams.get("next");
  const next = safeMemoNext(wanted === "/reset-password" ? MEMO_AUTH.reset : wanted);
  const go = (path: string) => NextResponse.redirect(`${origin}${path}`);

  if (code) {
    const supabase = await createClient();
    const { error } = await supabase.auth.exchangeCodeForSession(code);
    if (!error) {
      return go(next);
    }
  }

  if (next === MEMO_AUTH.reset) {
    return go(`${MEMO_AUTH.forgot}?error=link`);
  }

  const back = withMemoNext(MEMO_AUTH.signin, next);
  const cancelled = searchParams.get("error") === "access_denied" && !searchParams.get("error_code");
  if (cancelled) {
    return go(back);
  }

  // A confirmation link opened in another browser still confirms the email, so signing in works from there.
  return go(`${back}${back.includes("?") ? "&" : "?"}error=${code || searchParams.get("error_code") ? "link" : "auth"}`);
}
