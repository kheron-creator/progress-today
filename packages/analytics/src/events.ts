// Every Mixpanel event MemoPad sends from the live site, and the details each one carries.
//
// Only features people can see on the live site are here. Names read as what happened: "Track Started",
// "Beat Started", "Sign Up Prompt Skipped". Each group feeds one Mixpanel dashboard.
// When a hidden feature is switched on (memo-pad/lib/flags.ts), add its events here first.
//
// Details never include anything people write or name themselves (playlist names, their own tracks, emails):
// only MemoPad's own track and beat names, choices, counts and ids. Keep EVENTS.md at the repo root in step.
//
// Every event also carries: App, listener ("Guest" or "Member") and is_admin (so the team can be left out).

export const MEMO_PAD_PAGES = {
  home: "Home",
  listen: "Shared Track",
  signin: "Sign In",
  signup: "Sign Up",
  forgot: "Forgot Password",
  reset: "Reset Password",
} as const;
export type MemoPadPageKey = keyof typeof MEMO_PAD_PAGES;
export type MemoPadPage = (typeof MEMO_PAD_PAGES)[MemoPadPageKey];

type None = Record<string, never>;

/** `track` is the pillar ("Pillar 1 · Mentally"), or "Other" for anything outside the launch playlist. */
export type TrackInfo = { track_id: string; track: string };
/** MemoPad's own beats are named; anything else is "Own beat". */
export type BeatInfo = { beat: string; genre: string };
export type PlaylistKind = "The Six Pillars" | "Own playlist" | "None";
export type Deck = "Voice" | "Beat";
export type SignUpMethod = "Password" | "Google";
/** What made the sign-up prompt appear. */
export type PromptReason = "After listening" | "Loving a track" | "Chapters" | "Account menu" | "Notes" | "Trial ended";

export type EventCatalog = {
  // ---------- Overview: what people do ----------
  "Page Viewed": { page: MemoPadPage };
  /** A track begins. Once each time a track is opened or starts again after finishing, not on every pause and play. */
  "Track Started": TrackInfo & { playlist: PlaylistKind; from_start: boolean };
  /** Playback passed 25, 50 or 75% of the track. Jumping past a mark doesn't count. */
  "Track Progress": TrackInfo & { percent: 25 | 50 | 75 };
  "Track Finished": TrackInfo & { playlist: PlaylistKind };
  "Track Loved": TrackInfo;
  "Track Unloved": TrackInfo;
  "Track Shared": TrackInfo & { what: "Track" | "Chapter" | "Moment" };
  "Shared Track Played": TrackInfo;
  "Chapter Opened": TrackInfo & { chapter: number };
  "Playlist Started": { playlist: PlaylistKind; track_count: number };
  "Playlist Created": { track_count: number };
  "Playlist Edited": { change: "Renamed" | "Tracks added" | "Track removed" | "Reordered"; track_count: number };
  "Playlist Deleted": None;
  "Playlist Shared": { track_count: number };
  "Shared Playlist Added": { track_count: number };
  "Search Opened": None;
  "Listening Stats Opened": None;
  "View Changed": { view: "Listen time" | "Captions" };
  "Full Screen Opened": None;
  "Caption Refresh Pressed": TrackInfo;
  "Playback Failed": TrackInfo;

  // ---------- New user drop-off: first visit to account ----------
  "Sign Up Prompt Seen": { reason: PromptReason };
  "Sign Up Prompt Skipped": { reason: PromptReason };
  "Sign Up Prompt Accepted": { reason: PromptReason; to: "Sign Up" | "Sign In" };
  /** The form was sent or Google was opened. */
  "Sign Up Submitted": { method: SignUpMethod };
  /** `problem` is a short code, never the message or what was typed. */
  "Sign Up Failed": { method: SignUpMethod; problem: string };
  /** `prompt` is the prompt that led here in this visit, or "None". */
  "Signed Up": { method: SignUpMethod; prompt: PromptReason | "None" };
  "Signed In": { method: SignUpMethod };
  "Sign In Failed": { method: SignUpMethod; problem: string };
  "Welcome Tip Seen": { step: number };
  "Welcome Tips Skipped": { step: number };
  "Welcome Tips Finished": None;
  "Signed Out": None;
  "Account Deleted": None;

  // ---------- Mix: how people combine voice and beat ----------
  /**
   * Seconds actually heard with one mix. A new one starts whenever the track, beat, speed or what is playing
   * changes, and at least every 5 minutes. Add up `seconds` for listening time. Under 3 seconds isn't sent.
   */
  "Listened": {
    seconds: number;
    mix: "Voice and beat" | "Voice only" | "Beat only";
    track: string;
    beat: string;
    genre: string;
    speed: number;
    voice_volume: number;
    beat_volume: number;
    playlist: PlaylistKind;
  };
  "Mix Opened": None;
  "Genre Opened": { genre: string };
  /** `how`: picked from the list, ⏮ ⏭, the next one following on, the starting beat, or the one kept from last time. */
  "Beat Started": BeatInfo & { how: BeatHow };
  "Beat Removed": None;
  "Beat Order Changed": { genre: string; change: "Moved" | "Reset" };
  /** The ♡ on a beat in Mix is tapped. */
  "Beat Loved": { beat: string; genre: string };
  "Beat Unloved": { beat: string; genre: string };
  /** Your own beat playlists in Mix (made from any genre, like playlists of voice tracks). */
  "Beat Playlist Created": None;
  "Beat Playlist Edited": { change: "Beat added" | "Beat removed" | "Renamed" | "Deleted"; beat_count: number };
  /** Affirmations dragged into a new order in the list, or put back. */
  "Track Order Changed": { change: "Moved" | "Reset" };
  "Beat Ending Changed": { then: "Repeat beat" | "Play on" | "Shuffle" };
  /** A record tapped, to bring the voice or the beat in or out. */
  "Deck Switched": { deck: Deck; on: boolean };
  "Deck Muted": { deck: Deck; muted: boolean };
  "Volume Changed": { deck: Deck; percent: number };
  "Speed Changed": { from: number; to: number };
  "Line Pause Changed": { seconds: number };
};

export type BeatHow = "Picked" | "Next" | "Previous" | "Followed on" | "Starting beat" | "Kept from last time";
export type EventName = keyof EventCatalog;
