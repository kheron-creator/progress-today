import { MEMO_PAD_PATH, PROGRESS_PAD_PATH } from "@progress-today/auth";

/** Progress Pad's pages live under this path (app/progress-pad). */
export const BASE_PATH = PROGRESS_PAD_PATH;

/** Memo Pad's pages live under this path (app/memo-pad). */
export { MEMO_PAD_PATH };

/**
 * Puts the base path in front of a Progress Pad path ("/home" → "/progress-pad/home", "/" → "/progress-pad").
 * Anything else, like "#section" or a full web address, is left as it is.
 */
export function withBasePath(path: string) {
  if (!path.startsWith("/") || path.startsWith("//")) {
    return path;
  }

  return `${BASE_PATH}${path.replace(/^\/(?=$|[?#])/, "")}`;
}

/**
 * The path without the base path, as Progress Pad's own code writes it ("/progress-pad/home" → "/home").
 * Null when the path is outside Progress Pad (like "/memo-pad/"), which is a different app.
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
