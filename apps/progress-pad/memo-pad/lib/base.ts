// Memo Pad is served under /memo-pad (its pages are in app/memo-pad).
export const HOME = '/memo-pad';

/** Turns a root path like '/api/tts' into '/memo-pad/api/tts'. */
export const at = (path: string) => HOME + path;

/** Progress Pad lives beside Memo Pad in the same app. */
export const PROGRESS_PAD = '/progress-pad';

/**
 * Any element Memo Pad's screens look up by id. An id can be an input, a button,
 * a canvas, an audio element and so on; this type allows the members of all of them.
 */
export type El = HTMLElement &
  HTMLInputElement &
  HTMLTextAreaElement &
  HTMLSelectElement &
  Omit<HTMLButtonElement, "type"> &
  HTMLCanvasElement &
  HTMLAudioElement &
  HTMLAnchorElement &
  HTMLImageElement &
  HTMLDialogElement &
  HTMLDetailsElement;

/** document.getElementById for Memo Pad's screens. */
export const $ = (id: string) => document.getElementById(id) as El;
