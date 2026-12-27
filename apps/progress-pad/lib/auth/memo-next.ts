import { MEMO_PAD_PATH, PROGRESS_PAD_PATH } from "@progress-today/auth";

/** The screen where someone allows Claude to use their Progress Pad: the one page outside MemoPad to come back to. */
const CONNECT_PATH = `${PROGRESS_PAD_PATH}/oauth/consent`;

export const MEMO_AUTH = {
  signin: `${MEMO_PAD_PATH}/signin`,
  signup: `${MEMO_PAD_PATH}/signup`,
  forgot: `${MEMO_PAD_PATH}/forgot-password`,
  reset: `${MEMO_PAD_PATH}/reset-password`,
  callback: `${MEMO_PAD_PATH}/auth/callback`,
} as const;

/** Where to go after signing in: a MemoPad page on this site (like a shared memo), otherwise MemoPad's home. */
export function safeMemoNext(next: string | null | undefined) {
  try {
    const url = new URL(next ?? "", "https://memo.invalid");
    const inside = url.pathname === MEMO_PAD_PATH || url.pathname.startsWith(`${MEMO_PAD_PATH}/`);
    const authPage = [MEMO_AUTH.signin, MEMO_AUTH.signup, MEMO_AUTH.forgot, MEMO_AUTH.callback].some((path) => path === url.pathname);
    if (url.origin === "https://memo.invalid" && ((inside && !authPage) || url.pathname === CONNECT_PATH)) {
      return `${url.pathname}${url.search}`;
    }
  } catch {
    // not a usable address
  }

  return MEMO_PAD_PATH;
}

/** Adds the page to come back to, when it isn't just MemoPad's home. */
export function withMemoNext(path: string, next: string) {
  return next === MEMO_PAD_PATH ? path : `${path}?next=${encodeURIComponent(next)}`;
}
