import { MEMO_PAD_PATH, PROGRESS_PAD_PATH } from "@progress-today/auth";

/** Progress Pad is served under this path on the combined Progress Today site. */
export const BASE_PATH = PROGRESS_PAD_PATH;

/** Memo Pad lives beside Progress Pad on the same origin. */
export { MEMO_PAD_PATH };

/** Prefixes a root path (like "/brand/logo.png") with the base path, for anything Next does not prefix itself. */
export function withBasePath(path: string) {
  return `${BASE_PATH}${path}`;
}

/**
 * The path as Next's router wants it, without the base path ("/progress-pad/home" → "/home").
 * Null when the path is outside Progress Pad (like "/memo-pad/"), which the router can't open.
 */
export function stripBasePath(path: string) {
  if (!path.startsWith(BASE_PATH)) {
    return null;
  }

  const rest = path.slice(BASE_PATH.length);
  if (rest !== "" && !/^[/?#]/.test(rest)) {
    return null;
  }

  return rest.startsWith("/") ? rest : `/${rest}`;
}
