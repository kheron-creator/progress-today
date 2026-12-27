// Some things are kept in the browser without saying whose they are (a Reader draft, your own journal practices...).
// When a different account signs in on the same browser, they are put away for their owner and never shown to,
// or saved into, the new account. Signing back in brings them back.
const OWNER = 'mp.owner';
const PERSONAL = ['memopad-reader', 'memopad-reader-files', 'mp.practices', 'mp.joff', 'mp.cats', 'mp.pomo', 'mp.ytRecent'];

/** Call when an account signs in. True if the browser last belonged to someone else: reload, so nothing of theirs stays in memory. */
export function switchOwner(uid: string): boolean {
  try {
    const last = localStorage.getItem(OWNER);
    if (last === uid) return false;
    localStorage.setItem(OWNER, uid);
    if (!last) return false;
    for (const k of PERSONAL) {
      const theirs = localStorage.getItem(k), mine = localStorage.getItem(`${k}~${uid}`);
      if (theirs !== null) localStorage.setItem(`${k}~${last}`, theirs);
      if (mine !== null) localStorage.setItem(k, mine); else localStorage.removeItem(k);
      localStorage.removeItem(`${k}~${uid}`);
    }
    return true;
  } catch { return false; }
}
