import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";

import { MEMO_AUTH } from "@/lib/auth/memo-next";
import {
  GATE_COOKIE,
  GATE_MAX_AGE,
  isPersistentSession,
  RECOVERY_COOKIE,
  REDIRECTED_SEARCH,
  REMEMBER_COOKIE,
  withoutCookieLifetime,
} from "@/lib/auth/remember";
import { MEMO_PAD_PATH, stripBasePath, withBasePath } from "@/lib/base-path";

const recoveryAllowedPaths = new Set(["/reset-password", "/password-reset-success"]);

const protectedPrefixes = [
  "/home",
  "/triggers",
  "/profile",
  "/onboarding",
  "/dashboard",
  "/archive",
  "/active-mind-sweep",
  "/coming-soon",
  "/api",
  "/oauth",
];

// Remembers an OAuth consent request across sign in, so connecting an app resumes after login.
const OAUTH_RETURN_COOKIE = "pp-oauth-return";
const OAUTH_CONSENT_PATH = "/oauth/consent";
const oauthResumePaths = new Set(["/", "/home", "/onboarding"]);

// Memo Pad sends signed-out visitors to /login?return=memo-pad; after sign in they go back there.
const MEMO_RETURN_COOKIE = "pt-return-memo-pad";
const MEMO_RETURN_MAX_AGE = 60 * 30;
const memoReturnEntryPaths = new Set(["/login", "/signup"]);

function isProtectedPath(pathname: string) {
  return protectedPrefixes.some((prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`));
}

function isRecoveryPath(pathname: string) {
  return recoveryAllowedPaths.has(pathname) || pathname.startsWith("/auth/");
}

export async function updateSession(request: NextRequest) {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
  // Without the base path, like every path in this file.
  const pathname = stripBasePath(request.nextUrl.pathname) ?? request.nextUrl.pathname;
  const secure = request.nextUrl.protocol === "https:";

  if (!url || !key) {
    if (isProtectedPath(pathname)) {
      return redirectToPath(request, "/login");
    }

    return NextResponse.next({ request });
  }

  const persistSession = isPersistentSession(request.cookies.get(REMEMBER_COOKIE)?.value);
  let supabaseResponse = NextResponse.next({ request });

  const supabase = createServerClient(url, key, {
    cookies: {
      getAll() {
        return request.cookies.getAll();
      },
      setAll(cookiesToSet, headers) {
        cookiesToSet.forEach(({ name, value }) => request.cookies.set(name, value));
        supabaseResponse = NextResponse.next({ request });
        cookiesToSet.forEach(({ name, value, options }) =>
          supabaseResponse.cookies.set(
            name,
            value,
            persistSession ? options : withoutCookieLifetime(options),
          ),
        );
        Object.entries(headers).forEach(([headerName, value]) =>
          supabaseResponse.headers.set(headerName, value),
        );
      },
    },
  });

  // Do not put other logic between createServerClient and getClaims().
  const { data } = await supabase.auth.getClaims();
  const isSignedIn = Boolean(data?.claims);

  function finish(response: NextResponse) {
    if (!persistSession) {
      writeSessionAuthCookies(request, response);
    }

    if (pathname === "/password-reset-success") {
      response.cookies.set(RECOVERY_COOKIE, "", {
        path: "/",
        maxAge: 0,
        sameSite: "lax",
        httpOnly: true,
        secure,
      });
    }

    return response;
  }

  function redirectTo(path: string) {
    const redirectResponse = redirectToPath(request, path);
    copySetCookies(supabaseResponse, redirectResponse);
    return finish(redirectResponse);
  }

  if (request.nextUrl.searchParams.get(REDIRECTED_SEARCH) === "1") {
    const cleanUrl = request.nextUrl.clone();
    cleanUrl.searchParams.delete(REDIRECTED_SEARCH);
    const redirectResponse = NextResponse.redirect(cleanUrl);
    copySetCookies(supabaseResponse, redirectResponse);
    redirectResponse.cookies.set(GATE_COOKIE, "1", {
      path: "/",
      maxAge: GATE_MAX_AGE,
      sameSite: "lax",
      httpOnly: true,
      secure,
    });
    return finish(redirectResponse);
  }

  const inRecovery = request.cookies.get(RECOVERY_COOKIE)?.value === "1";

  if (isSignedIn && inRecovery && !isRecoveryPath(pathname)) {
    return redirectTo("/reset-password");
  }

  const oauthReturn = request.cookies.get(OAUTH_RETURN_COOKIE)?.value;

  if (isSignedIn && oauthReturn && oauthResumePaths.has(pathname)) {
    const consentUrl = request.nextUrl.clone();
    consentUrl.pathname = withBasePath(OAUTH_CONSENT_PATH);
    consentUrl.search = oauthReturn.startsWith("?") ? oauthReturn : "";
    const response = NextResponse.redirect(consentUrl);
    copySetCookies(supabaseResponse, response);
    response.cookies.set(OAUTH_RETURN_COOKIE, "", { path: "/", maxAge: 0 });
    return finish(response);
  }

  if (!isSignedIn && pathname === OAUTH_CONSENT_PATH) {
    // PRODUCTION ONLY: sign in on MemoPad's page, then come back to the approval screen.
    const signInUrl = request.nextUrl.clone();
    signInUrl.pathname = MEMO_AUTH.signin;
    signInUrl.search = "";
    signInUrl.searchParams.set("next", `${request.nextUrl.pathname}${request.nextUrl.search}`);
    const response = NextResponse.redirect(signInUrl);
    copySetCookies(supabaseResponse, response);
    return finish(response);
  }

  const wantsMemoPad = memoReturnEntryPaths.has(pathname) && request.nextUrl.searchParams.get("return") === "memo-pad";

  if (isSignedIn && (wantsMemoPad || (pathname === "/home" && request.cookies.get(MEMO_RETURN_COOKIE)?.value === "1"))) {
    const memoUrl = request.nextUrl.clone();
    memoUrl.pathname = MEMO_PAD_PATH;
    memoUrl.search = "";
    const response = NextResponse.redirect(memoUrl);
    copySetCookies(supabaseResponse, response);
    response.cookies.set(MEMO_RETURN_COOKIE, "", { path: "/", maxAge: 0 });
    return finish(response);
  }

  if (!isSignedIn && wantsMemoPad) {
    supabaseResponse.cookies.set(MEMO_RETURN_COOKIE, "1", {
      path: "/",
      maxAge: MEMO_RETURN_MAX_AGE,
      sameSite: "lax",
      httpOnly: true,
      secure,
    });
  }

  if (isSignedIn && pathname === "/") {
    return redirectTo("/home");
  }

  if (!isSignedIn && pathname === "/reset-password") {
    return redirectTo("/forgot-password");
  }

  if (!isSignedIn && isProtectedPath(pathname)) {
    return redirectTo("/login");
  }

  return finish(supabaseResponse);
}

function redirectToPath(request: NextRequest, path: string) {
  const url = request.nextUrl.clone();
  url.pathname = withBasePath(path);
  url.search = "";
  return NextResponse.redirect(url);
}

function copySetCookies(from: NextResponse, to: NextResponse) {
  const setCookies = from.headers.getSetCookie();
  if (setCookies.length > 0) {
    for (const cookie of setCookies) {
      to.headers.append("Set-Cookie", cookie);
    }
    return;
  }

  for (const cookie of from.cookies.getAll()) {
    to.cookies.set(cookie.name, cookie.value);
  }
}

function hasSetAuthCookies(response: NextResponse) {
  if (response.cookies.getAll().some((cookie) => cookie.name.startsWith("sb-"))) {
    return true;
  }

  return response.headers.getSetCookie().some((header) => header.startsWith("sb-"));
}

function writeSessionAuthCookies(request: NextRequest, response: NextResponse) {
  if (hasSetAuthCookies(response)) {
    return;
  }

  const secure = request.nextUrl.protocol === "https:";

  for (const cookie of request.cookies.getAll()) {
    if (!cookie.name.startsWith("sb-")) {
      continue;
    }

    response.cookies.set(cookie.name, cookie.value, {
      path: "/",
      sameSite: "lax",
      httpOnly: false,
      secure,
    });
  }
}
