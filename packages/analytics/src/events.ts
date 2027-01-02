// Every Mixpanel event Progress Today sends, and the properties each one carries.
//
// Names read as a sentence about what the person did: "<App>: <Verb> <What> [in/on <Where>]".
//   Progress Pad: Viewed Triggers Page
//   Progress Pad: Clicked Triggers in Nav Bar
//   Memo Pad: Played Memo
//
// Properties never include what people write (titles, notes, journal text, memo names):
// only kinds, counts, dates and ids. Keep EVENTS.md at the repo root in step with this file.

export type AppName = "Progress Pad" | "Memo Pad";

// ---------- pages ----------

/** Progress Pad pages, by path (without the /progress-pad prefix). */
export const PROGRESS_PAD_PAGES = {
  "/": "Landing",
  "/login": "Sign In",
  "/signup": "Sign Up",
  "/forgot-password": "Forgot Password",
  "/reset-password": "Reset Password",
  "/password-reset-success": "Password Reset Success",
  "/onboarding": "Onboarding",
  "/home": "Progress Today",
  "/dashboard": "Dashboard",
  "/triggers": "Triggers",
  "/archive": "Archive",
  "/active-mind-sweep": "Active Mind Sweep",
  "/active-mind-sweep/float": "Mind Sweep Pop-Out",
  "/profile": "Profile",
  "/coming-soon": "Coming Soon",
  "/design-system": "Design System",
  "/oauth/consent": "Connect an App",
} as const;
export type ProgressPadPage = (typeof PROGRESS_PAD_PAGES)[keyof typeof PROGRESS_PAD_PAGES] | "Other";

export const MEMO_PAD_PAGES = {
  home: "Home",
  reader: "Reader",
  play: "Play",
  create: "Create",
  listen: "Shared Memo",
  sweep: "Mind Sweep Pop-Out",
} as const;
export type MemoPadPageKey = keyof typeof MEMO_PAD_PAGES;
export type MemoPadPage = (typeof MEMO_PAD_PAGES)[MemoPadPageKey];

type WritingKind = "gratitude" | "quotes" | "journal" | "reflections" | "done";

/** "Added Gratitude Entry", "Added Done List Win"… one readable name per Progress Pad writing section. */
export const WRITING_ADDED = {
  gratitude: "Added Gratitude Entry",
  quotes: "Added Quote",
  journal: "Added Journal Entry",
  reflections: "Added Reflection",
  done: "Added Done List Win",
} as const satisfies Record<WritingKind, string>;

/** How something got into the Pad: typed by hand, filed by PT, added in the Mind Sweep pop-out, or a favourited line. */
export type PadVia = "typed" | "pt" | "pop_out" | "favourite" | "content";

type PP<Name extends string> = `Progress Pad: ${Name}`;
type MP<Name extends string> = `Memo Pad: ${Name}`;
type None = Record<string, never>;

export type EventCatalog = {
  // ---------- page views ----------
  [K in PP<`Viewed ${ProgressPadPage} Page`>]: { path: string; step?: string };
} & {
  [K in MP<`Viewed ${MemoPadPage} Page`>]: { path: string };
} & {
  // ---------- clicks (nav bar, menus, buttons) ----------
  // The name says what was clicked and where, e.g. "Progress Pad: Clicked Triggers in Nav Bar".
  [K in PP<`Clicked ${string}`>]: { page: ProgressPadPage };
} & {
  [K in MP<`Clicked ${string}`>]: { page: MemoPadPage };
} & {
  // ---------- Progress Pad: account ----------
  "Progress Pad: Signed Up": { method: "password"; needs_email_confirmation: boolean };
  "Progress Pad: Signed In": { method: "password"; remember_me: boolean };
  "Progress Pad: Signed Out": None;
  "Progress Pad: Completed Onboarding": { reasons: string[]; space_for: string[]; routine: string[]; trigger_count: number; check_in: string | null };
  "Progress Pad: Set Check-In Time": { check_in: string | null };
  "Progress Pad: Uploaded Profile Photo": None;
  "Progress Pad: Removed Profile Photo": None;
  "Progress Pad: Deleted Account": None;

  // ---------- Progress Pad: daily practice ----------
  "Progress Pad: Rated Life Pillars": { on_date: string; rated_count: number; average_rating: number | null };
  "Progress Pad: Deleted Writing Entry": None;
  "Progress Pad: Added Mind Sweep Item": { on_date: string; has_notes: boolean };
  "Progress Pad: Completed Mind Sweep Item": None;
  "Progress Pad: Reopened Mind Sweep Item": None;
  "Progress Pad: Deleted Mind Sweep Item": { count: number };

  // ---------- Progress Pad: My affirmations card (Memo Pad tracks on the home page) ----------
  "Progress Pad: Played Affirmation Track": { memo_id: string; duration_s: number };

  // ---------- Progress Pad: triggers ----------
  "Progress Pad: Created Trigger": { from_template: boolean };
  "Progress Pad: Deleted Trigger": None;
  "Progress Pad: Created Scenario": { trigger_count: number };
  "Progress Pad: Deleted Scenario": None;
  "Progress Pad: Saved Day Plan": { days_changed: number; triggers_planned: number };
  "Progress Pad: Completed Trigger": { on_date: string };
  "Progress Pad: Unticked Trigger": { on_date: string };

  // ---------- Memo Pad: library and player ----------
  "Memo Pad: Uploaded Memo": { duration_s: number; size_mb: number; compressed: boolean };
  "Memo Pad: Edited Memo": { memo_id: string; duration_s: number; recorded_more: boolean };
  "Memo Pad: Voice Cleaned": { memo_id: string; duration_s: number };
  "Memo Pad: Played Memo": { memo_id: string; own: boolean; duration_s: number; in_playlist: boolean };
  "Memo Pad: Finished Memo": { memo_id: string; duration_s: number };
  "Memo Pad: Shared Memo": { memo_id: string; public: boolean; at: "memo" | "chapter" | "moment"; opens_with?: string; with_settings?: string };
  "Memo Pad: Deleted Memo": { memo_id: string };
  "Memo Pad: Saved Memo Offline": { memo_id: string };
  /** Songs vs beats: a person's own track moved from Your beats to the library (Songs), or the other way. */
  "Memo Pad: Moved Beat to Library": { memo_id: string };
  "Memo Pad: Moved Memo to Beats": { memo_id: string };
  "Memo Pad: Started Playlist": { item_count: number };
  "Memo Pad: Shared Playlist": { item_count: number };
  "Memo Pad: Created Transcript": { memo_id: string; source: "speech" | "captions" | "elevenlabs" };
  "Memo Pad: Converted File": { format: string; added_to_library: boolean };

  // ---------- Memo Pad: making things ----------
  "Memo Pad: Wrote Affirmations With AI": { count: number; tone: string; style: string; page: MemoPadPage };
  "Memo Pad: Started Reading Aloud": { lines: number; voice: string };
  "Memo Pad: Played Voice and Beat": None;
  "Memo Pad: Sent PT Chat Message": None;
  "Memo Pad: Listened to Shared Memo": { memo_id: string };
  "Memo Pad: Made Beat With AI": { mood: string; seconds: number };
  /** `beat` is only filled in for MemoPad's own beats and sounds, never for a person's own files or YouTube links. */
  "Memo Pad: Chose Beat": { type: "memopad" | "sound" | "own" | "youtube"; beat: string | null };
  "Memo Pad: Played Beat Playlist": { own: boolean };
  "Memo Pad: Beat Player Opened": Record<string, never>;
  "Memo Pad: Beat Player Closed": Record<string, never>;
  "Memo Pad: Voice Muted": Record<string, never>;
  "Memo Pad: Voice Unmuted": Record<string, never>;
  "Memo Pad: Beat Muted": Record<string, never>;
  "Memo Pad: Beat Unmuted": Record<string, never>;
  "Memo Pad: Created Beat Playlist": None;
  "Memo Pad: Edited Beat Playlist": { beat_count: number };
  "Memo Pad: Deleted Beat Playlist": None;
  /** The ♡ on a beat in Mix. */
  "Memo Pad: Loved Beat": { beat: string; genre: string };
  "Memo Pad: Unloved Beat": { beat: string; genre: string };

  // ---------- Memo Pad: the Pad ----------
  "Memo Pad: Completed Pad Introduction": { triggers_created: number; triggers_planned: number; prompt_count: number; tutorial_on: boolean };
  "Memo Pad: Skipped Pad Introduction": None;
  "Memo Pad: Edited Pad Entry": { kind: string };
  "Memo Pad: Deleted Writing Entry": None;
  "Memo Pad: Added Mind Sweep Item": { via: PadVia };
  "Memo Pad: Completed Mind Sweep Item": { via: PadVia };
  "Memo Pad: Reopened Mind Sweep Item": { via: PadVia };
  "Memo Pad: Moved Mind Sweep Item": { count: number; via: PadVia };
  /** A to-do put in an Eisenhower box, or taken out of one (`none`). */
  "Memo Pad: Sorted Mind Sweep Item": { box: string; via: PadVia };
  "Memo Pad: Deleted Mind Sweep Item": { count: number };
  "Memo Pad: Created Trigger": { via: PadVia };
  "Memo Pad: Added Triggers to Day": { count: number; via: PadVia };
  "Memo Pad: Added Scenario to Day": None;
  "Memo Pad: Removed Triggers From Day": { count: number };
  "Memo Pad: Removed Scenario From Day": None;
  "Memo Pad: Completed Trigger": { on_date: string; via: PadVia };
  "Memo Pad: Unticked Trigger": { on_date: string; via: PadVia };
  "Memo Pad: Started Focus Timer": { minutes: number };
  "Memo Pad: Finished Focus Timer": { minutes: number };
  "Memo Pad: Rated Life Pillar": { pillar: string; on_date: string; via: PadVia };
  "Memo Pad: Added Pillar Note": { pillar_count: number; via: PadVia };
  "Memo Pad: Deleted Pillar Note": None;
  "Memo Pad: Saved Pillar Check-In": { on_date: string; rated_count: number };
  "Memo Pad: Added Journal Practice": { every_day: boolean };
  "Memo Pad: Got Month Insights From PT": None;
  "Memo Pad: Created Note": { via: PadVia };
  /** Once per opening of a note: notes autosave while you type. */
  "Memo Pad: Edited Note": None;
  "Memo Pad: Made Content": { kind: string; source: string };
  "Memo Pad: Started Teleprompter": { mode: string };
  "Memo Pad: Deleted Note": None;
  "Memo Pad: Added Memory Box Note": None;
  "Memo Pad: Deleted Memory Box Note": None;
  "Memo Pad: Got Sprint Ideas From PT": { count: number };
  "Memo Pad: Deleted Sprint Idea": None;
  "Memo Pad: Started Sprint": { step_count: number; via: PadVia };
  "Memo Pad: Updated Sprint": { change: string };
  "Memo Pad: Completed Sprint Step": None;
  "Memo Pad: Reopened Sprint Step": None;
  "Memo Pad: Finished Sprint": { step_count: number };
  /** Launch mode: the sign-up prompt guests see after listening, or when they tap a favourite or a chapter. */
  "Memo Pad: Saw Sign Up Prompt": { why: string };
  "Memo Pad: Skipped Sign Up Prompt": None;
  /** A small card in the corner: "sign up", "milestone" or "share". */
  "Memo Pad: Saw Nudge": { kind: string };
  "Memo Pad: Followed Nudge": { kind: string };
  /** Affirmations dragged into a new order in the list, or put back. */
  "Memo Pad: Reordered Tracks": { change: "Moved" | "Reset" };
  "Memo Pad: Opened Sign Up": { from: string };
  /** Playlist version: a listener switched the captions look (drift, card or glow). */
  "Memo Pad: Changed Caption Look": { look: string };
  /** Free trial (3a): a guest's first active use, the prompt when the minutes run out, and a sign-up that came from that prompt. */
  trial_start: { minutes: number };
  trial_end_prompt: { minutes: number };
  signup_from_trial: None;
  "Memo Pad: Refreshed Captions": { track_id: string };
  /** Captions were lined up again with the voice on this device (average line offset before and after, seconds). */
  "Memo Pad: Captions Re-Synced": { before_s: number; after_s: number };
  /** The welcome tips after sign-up (switch "tour"). */
  "Memo Pad: Saw Welcome Tip": { step: number };
  "Memo Pad: Skipped Welcome Tips": { step: number };
  /** X3-2 voice and beat lanes under the main player (switch "lanes"). */
  "Memo Pad: Lanes Play Both": None;
  "Memo Pad: Lanes Pause Both": None;
  "Memo Pad: Lanes Beat Hidden": None;
  "Memo Pad: Lanes Beat Shown": None;
  "Memo Pad: Lanes Voice Seek": None;
  "Memo Pad: Lanes Beat Seek": None;
  "Memo Pad: Lanes Voice Volume": None;
  "Memo Pad: Lanes Beat Volume": None;
  /** D1 Twin decks: a record tapped to switch that track in or out, and ⏮ ⏭ under it. */
  "Memo Pad: Decks Switch": { track: string; on: boolean };
  "Memo Pad: Decks Skip": { track: string; dir: number };
} & {
  [K in PP<(typeof WRITING_ADDED)[WritingKind]>]: { on_date: string; has_notes: boolean };
} & {
  [K in MP<(typeof WRITING_ADDED)[WritingKind]>]: { on_date: string; via: PadVia };
};

export type EventName = keyof EventCatalog;
