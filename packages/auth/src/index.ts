// One sign-in for Progress Pad and Memo Pad: both apps keep the Supabase session in the same
// cookies on the same origin, so signing in to one signs you in to the other.

export const SUPABASE_URL_FALLBACK = "https://hiwgaywnfxzeptflxrsi.supabase.co";

/** Progress Pad's "Remember me" choice, shared by both apps. */
export const REMEMBER_COOKIE = "pp-remember";
export const persistentMaxAge = 400 * 24 * 60 * 60;

/** Where each app lives on the combined site. */
export const PROGRESS_PAD_PATH = "/progress-pad";
export const MEMO_PAD_PATH = "/memo-pad";

/** The shared sign-in page, which sends you back to Memo Pad afterwards. */
export const MEMO_PAD_LOGIN_URL = `${PROGRESS_PAD_PATH}/login?return=memo-pad`;

export type CookieOptions = {
  path?: string;
  maxAge?: number;
  expires?: Date;
  sameSite?: true | false | "lax" | "strict" | "none";
  secure?: boolean;
  domain?: string;
};

export function isPersistentSession(rememberValue: string | undefined) {
  return rememberValue === "1";
}

export function readRememberPreference() {
  if (typeof document === "undefined") {
    return false;
  }

  for (const part of document.cookie.split(";")) {
    const [name, ...rest] = part.trim().split("=");
    if (name === REMEMBER_COOKIE) {
      return isPersistentSession(rest.join("="));
    }
  }

  return false;
}

export function withoutCookieLifetime<T extends object>(options: T) {
  const rest = { ...options } as T & { maxAge?: unknown; expires?: unknown };
  delete rest.maxAge;
  delete rest.expires;
  return rest;
}

export function serializeCookie(name: string, value: string, options: CookieOptions) {
  const parts = [`${name}=${encodeURIComponent(value)}`, `Path=${options.path ?? "/"}`];

  if (typeof options.maxAge === "number") {
    parts.push(`Max-Age=${options.maxAge}`);
  }

  if (options.expires instanceof Date) {
    parts.push(`Expires=${options.expires.toUTCString()}`);
  }

  if (options.domain) {
    parts.push(`Domain=${options.domain}`);
  }

  const sameSite =
    options.sameSite === true ? "Strict" : options.sameSite === false ? undefined : options.sameSite;
  parts.push(sameSite ? `SameSite=${sameSite.charAt(0).toUpperCase()}${sameSite.slice(1)}` : "SameSite=Lax");

  if (options.secure) {
    parts.push("Secure");
  }

  return parts.join("; ");
}

/** Cookie storage for `createBrowserClient` from @supabase/ssr, honouring "Remember me". */
export const browserCookies = {
  getAll() {
    return document.cookie
      .split(";")
      .map((part) => part.trim())
      .filter(Boolean)
      .map((part) => {
        const separator = part.indexOf("=");
        return {
          name: separator === -1 ? part : part.slice(0, separator),
          value: separator === -1 ? "" : decodeURIComponent(part.slice(separator + 1)),
        };
      });
  },
  setAll(cookiesToSet: { name: string; value: string; options: CookieOptions }[]) {
    const persist = readRememberPreference();
    cookiesToSet.forEach(({ name, value, options }) => {
      const nextOptions = persist ? { ...options, maxAge: persistentMaxAge } : withoutCookieLifetime(options);
      document.cookie = serializeCookie(name, value, nextOptions);
    });
  },
};
