// Mixpanel for Memo Pad. Same project and same user identity as Progress Pad (see packages/analytics).
//
// Every page sends "Memo Pad: Viewed <Page> Page". Clicks on the buttons listed below send
// "Memo Pad: Clicked <what>", e.g. "Memo Pad: Clicked Share Button" or "Memo Pad: Clicked Reader in Nav Bar".
import {
  identifyUser,
  initAnalytics,
  MEMO_PAD_PAGES,
  resetAnalytics,
  track,
  WRITING_ADDED,
  type MemoPadPage,
  type MemoPadPageKey,
  type PadVia,
} from '@progress-today/analytics';
import { supabase } from './cloud';

export { track };
export type { PadVia };

/** A gratitude, quote, journal entry, reflection or win saved from Memo Pad, e.g. "Memo Pad: Added Quote". */
export function trackWriting(kind: string, on_date: string, via: PadVia) {
  if (kind in WRITING_ADDED) track(`Memo Pad: ${WRITING_ADDED[kind as keyof typeof WRITING_ADDED]}`, { on_date, via });
}

/**
 * What each button is called in Mixpanel, by its id in the page.
 * Left out on purpose, to stay inside Mixpanel's free tier: player controls (play/pause, skip, previous/next),
 * display toggles (full screen, light, blackout, shuffle, loop, sleep, captions), buttons that only open a
 * settings panel, and buttons whose result already sends its own event (Share → "Shared Memo",
 * Play Playlist → "Started Playlist", Compress → "Converted File", Write for me → "Wrote Affirmations With AI").
 */
const CLICKS: Record<string, string> = {
  // ---------- home: library ----------
  libSearchBtn: 'Search Library Button',
  libSearchX: 'Close Library Search Button',
  favBtn: 'Favourites Button',
  chooseBtn: 'Add Audio Button',
  browse: 'Choose Audio Button',
  closeSide: 'Close Library Button',
  moreBtn: 'Library Button',
  readerLink: 'Reader in Make Menu',
  playLink: 'Play in Make Menu',
  statRow: 'Listening Dashboard',
  signOut2: 'Sign Out in Library',
  notesSoon: 'Notes Coming Soon Tab',
  signOut: 'Sign Out in Settings',
  logoPad: 'Progress Pad Logo',
  ppTop: 'Progress Pad in Header',
  sweepPop: 'Pop Out Mind Sweep in Header',
  // ---------- home: player ----------
  shareBtn: 'Share Button',
  catBtn: 'Add Category Button',
  loveBtn: 'Love Button',
  vizFs: 'Full Screen Visualiser Button',
  readIc: 'Read-Along Button',
  readBtn: 'Read-Along in Settings',
  sOpen: 'Search Transcript Button',
  beatBtn: 'Add a Beat Button',
  ybStop: 'Stop YouTube Beat Button',
  txBtn: 'Transcript Button',
  mainBtn: 'Favourite Button',
  favGo: 'My Favourites Button',
  addch: 'Add Chapter Button',
  // ---------- home: settings ----------
  moreSet: 'More Settings',
  offBtn: 'Save for Offline in Settings',
  ppIntroBtn: 'Pad Introduction in Settings',
  tutVidBtn: 'Tutorial Videos in Settings',
  installBtn: 'Install App in Settings',
  convBtn: 'Make an MP3 in Settings',
  pasteBtn: 'Paste Script in Settings',
  srtBtn: 'Import Transcript in Settings',
  rechapBtn: 'Rebuild Chapters in Settings',
  expTxt: 'Download Transcript in Settings',
  expSrt: 'Download Captions in Settings',
  delBtn: 'Delete Memo in Settings',
  // ---------- home: dialogs ----------
  scriptGo: 'Use This Script',
  plNewGo: 'Create Playlist',
  pmAdd: 'Add Playlist',
  trgNewGo: 'Create Trigger Link',
  favCopyAll: 'Copy All Favourites',
  peUp: 'Upload Into Playlist',
  pePick: 'Pick Memos for Playlist',
  pePickGo: 'Add Memos to Playlist',
  peDel: 'Delete Playlist',
  // ---------- reader ----------
  load: 'Ready to Read Button',
  saveMp3: 'Save as MP3 Button',
  sendGo: 'Make MP3 and Send',
  another: 'New One Button',
  edit: 'Edit Text Button',
  rChap: 'Chapters Button',
  // ---------- play ----------
  saveVid: 'Save as Video Button',
  pasteRead: 'Read It in This Voice',
  pasteReader: 'Open in Reader',
  ytLoad: 'Load YouTube Beat',
  // ---------- create ----------
  recBtn: 'Start Recording Button',
  write: 'Write for Me Button', // Reader's button is covered by "Wrote Affirmations With AI"
  playNow: 'Play Now Button',
  aiMake: 'Make My Beat Button',
  aiSave: 'Send Beat to MemoPad',
  make: 'Make My Track Button',
  save: 'Send to MemoPad',
  dl: 'Download MP3 Button',
  // ---------- shared memo ----------
};

/** Links in the top nav bar, by where they go. */
const NAV: Record<string, string> = {
  '/memo-pad': 'Home in Nav Bar',
  '/memo-pad/reader': 'Reader in Nav Bar',
  '/memo-pad/mix': 'Play in Nav Bar',
  '/memo-pad/create': 'Create in Nav Bar',
  '/memo-pad?fav=1': 'Favourites in Nav Bar',
};

function clickName(target: Element, page: MemoPadPage): string | null {
  const marked = target.closest<HTMLElement>('[data-track]');
  if (marked?.dataset.track) return marked.dataset.track;
  const navLink = target.closest<HTMLAnchorElement>('nav.tabs a, a.brand');
  if (navLink) return navLink.classList.contains('brand') ? 'MemoPad Logo' : NAV[navLink.getAttribute('href') ?? ''] ?? null;
  if (target.closest('a.pplink')) return 'Open Progress Pad in Library';
  const withId = target.closest<HTMLElement>('button[id], a[id]');
  if (!withId || (withId.id === 'write' && page !== 'Create')) return null;
  return CLICKS[withId.id] ?? null;
}

/** Starts Mixpanel on a Memo Pad page, records the page view, clicks, and sign in / sign out. */
export function startAnalytics(pageKey: MemoPadPageKey) {
  const page: MemoPadPage = MEMO_PAD_PAGES[pageKey];
  initAnalytics({
    token: process.env.NEXT_PUBLIC_MIXPANEL_TOKEN,
    apiHost: process.env.NEXT_PUBLIC_MIXPANEL_API_HOST,
    app: 'Memo Pad',
    debug: process.env.NODE_ENV === 'development',
  });
  // The Pad in the side window is this same page inside itself (?embed=1), so it isn't a second page view.
  const inSideWindow = window.parent !== window && new URLSearchParams(location.search).has('embed');
  if (!inSideWindow) track(`Memo Pad: Viewed ${page} Page`, { path: location.pathname });
  document.addEventListener('click', e => {
    const what = e.target instanceof Element ? clickName(e.target, page) : null;
    if (what) track(`Memo Pad: Clicked ${what}`, { page });
  }, { capture: true });
  if (!supabase) return;
  supabase.auth.getSession().then(({ data }) => identifyUser(data.session?.user.id)).catch(() => {});
  supabase.auth.onAuthStateChange((event, session) => {
    if (event === 'SIGNED_OUT') resetAnalytics();
    else identifyUser(session?.user.id);
  });
}
