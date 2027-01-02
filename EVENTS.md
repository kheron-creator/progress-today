# Mixpanel events

Project: **Progress & Memo Pad**. Both apps send to it.

## How events are named

Every event reads as a sentence about what the person did:

**`<App>: <Did what> [in/on where]`**

| Kind | Pattern | Examples |
|---|---|---|
| Page opened | `<App>: Viewed <Page> Page` | `Progress Pad: Viewed Triggers Page` · `Memo Pad: Viewed Reader Page` |
| Something clicked | `<App>: Clicked <What> [in <Where>]` | `Progress Pad: Clicked Triggers in Nav Bar` · `Memo Pad: Clicked Share Button` |
| Something done | `<App>: <Verb> <Thing>` | `Progress Pad: Added Gratitude Entry` · `Memo Pad: Played Memo` |

- Every event has an `App` property (`Progress Pad` / `Memo Pad`). Click events also have `page`, the page the click happened on.
- **Who:** people are identified by their Supabase user ID in both apps, so one person is one Mixpanel user. Before sign-in, events go to an anonymous `$device:` ID, which Mixpanel merges into the user when they sign in (the `Identify` event).
- **Privacy:** events never include what people write, such as titles, notes, journal text, memo names or affirmations. IP addresses aren't stored, so City and Country show "(not set)".
- **Source of truth:** [`packages/analytics/src/events.ts`](packages/analytics/src/events.ts) for names and properties. Progress Pad click names are in `data-track="…"` attributes. Memo Pad click names are in [`apps/progress-pad/memo-pad/lib/analytics.ts`](apps/progress-pad/memo-pad/lib/analytics.ts).

---

## Progress Pad

### Pages viewed: `Progress Pad: Viewed <Page> Page`
| Page | Path |
|---|---|
| Landing | `/progress-pad` |
| Sign In · Sign Up · Forgot Password · Reset Password · Password Reset Success | `/login` · `/signup` · `/forgot-password` · `/reset-password` · `/password-reset-success` |
| Onboarding | `/onboarding`, `/onboarding/<step>` (property `step`) |
| **Progress Today** (the daily home page) | `/home` |
| Dashboard | `/dashboard` |
| Triggers | `/triggers` |
| Archive | `/archive` |
| Active Mind Sweep | `/active-mind-sweep` |
| Mind Sweep Pop-Out | `/active-mind-sweep/float` |
| Profile | `/profile` |
| Coming Soon · Design System · Connect an App | `/coming-soon` · `/design-system` · `/oauth/consent` |

### Clicks: `Progress Pad: Clicked …`
| Event | What was clicked |
|---|---|
| `Clicked Dashboard in Nav Bar` | Dashboard in the top nav (desktop) |
| `Clicked Active Mind Sweep in Nav Bar` | Active Mind Sweep in the top nav |
| `Clicked Progress Today in Nav Bar` | The green PROGRESS TODAY button |
| `Clicked Triggers in Nav Bar` | Triggers in the top nav |
| `Clicked Archive in Nav Bar` | Archive in the top nav |
| `Clicked Create a Track in My Affirmations` / `Clicked Open Memo Pad in My Affirmations` | Links on the My affirmations card on Progress Today |
| `Clicked <item> in Menu` | The same items in the phone menu |
| `Clicked Logo in Header` | Progress Today logo |
| `Clicked Memo Pad in Header` | The MemoPad (🎧) button |
| `Clicked Notifications in Header` | The bell |
| `Clicked Profile in Account Menu` | Profile, in the avatar menu |
| `Clicked Log Out in Account Menu` | Log out, in the avatar menu |
| `Clicked Get Started on Landing Page` / `Clicked Sign In on Landing Page` | Landing page buttons |
| `Clicked Sign In With Google` / `Clicked Sign Up With Google` | Google buttons on the sign-in and sign-up pages |

### Account
| Event | When | Properties |
|---|---|---|
| `Signed Up` | Email sign-up succeeds | `method`, `needs_email_confirmation` |
| `Signed In` | Email and password sign-in succeeds | `method`, `remember_me` |
| `Signed Out` | Log out | — |
| `Completed Onboarding` | Last onboarding step saved | `reasons`, `space_for`, `routine` (chosen options), `trigger_count`, `check_in` |
| `Set Check-In Time` | Check-in reminder changed in Profile | `check_in` |
| `Uploaded Profile Photo` / `Removed Profile Photo` | Profile photo saved or removed | — |
| `Deleted Account` | "Clear data" deletes the account | — |

### Daily practice
| Event | When | Properties |
|---|---|---|
| `Played Affirmation Track` | A Memo Pad track is played from the My affirmations card | `memo_id`, `duration_s` |
| `Rated Life Pillars` | Pillar ratings saved | `on_date`, `rated_count`, `average_rating` |
| `Added Gratitude Entry` | Gratitude added | `on_date`, `has_notes` |
| `Added Quote` | Quote added | `on_date`, `has_notes` |
| `Added Journal Entry` | Let's Journal entry added | `on_date`, `has_notes` |
| `Added Reflection` | Reflection added | `on_date`, `has_notes` |
| `Added Done List Win` | Done List win added | `on_date`, `has_notes` |
| `Deleted Writing Entry` | Any of the above deleted | — |
| `Added Mind Sweep Item` | Item added to Mind Sweep | `on_date`, `has_notes` |
| `Completed Mind Sweep Item` / `Reopened Mind Sweep Item` | Item ticked or unticked | — |
| `Deleted Mind Sweep Item` | Items deleted | `count` |

### Triggers
| Event | When | Properties |
|---|---|---|
| `Created Trigger` / `Deleted Trigger` | Trigger added to or removed from the library | `from_template` (created only) |
| `Created Scenario` / `Deleted Scenario` | Scenario saved or removed | `trigger_count` (created only) |
| `Saved Day Plan` | Triggers or scenarios planned onto days | `days_changed`, `triggers_planned` |
| `Completed Trigger` / `Unticked Trigger` | Trigger ticked or unticked for a day | `on_date` |

---

## Memo Pad

### Pages viewed: `Memo Pad: Viewed <Page> Page`
| Page | Path |
|---|---|
| Home (library and player) | `/memo-pad` |
| Reader | `/memo-pad/reader` |
| Play (voice over a YouTube beat) | `/memo-pad/mix` |
| Create | `/memo-pad/create` |
| Shared Memo (public link, no sign-in) | `/memo-pad/listen` |
| Mind Sweep Pop-Out (only when it opens as its own window) | `/memo-pad/sweep` |

### Clicks: `Memo Pad: Clicked …`
| Where | Events |
|---|---|
| Nav bar | `Clicked Home in Nav Bar`, `Clicked Reader in Nav Bar`, `Clicked Play in Nav Bar`, `Clicked Create in Nav Bar`, `Clicked Favourites in Nav Bar`, `Clicked MemoPad Logo` |
| Back to Progress Pad | `Clicked Progress Pad in Header`, `Clicked Progress Pad Logo`, `Clicked Open Progress Pad in Library` |
| Header | `Clicked Pop Out Mind Sweep in Header` |
| Library | `Clicked Library Button`, `Clicked Search Library Button`, `Clicked Favourites Button`, `Clicked Add Audio Button`, `Clicked Choose Audio Button`, `Clicked Reader in Make Menu`, `Clicked Play in Make Menu`, `Clicked Listening Dashboard`, `Clicked Sign Out in Library` |
| Player | `Clicked Share Button`, `Clicked Love Button`, `Clicked Favourite Button`, `Clicked My Favourites Button`, `Clicked Transcript Button`, `Clicked Search Transcript Button`, `Clicked Read-Along Button`, `Clicked Add a Beat Button`, `Clicked Stop YouTube Beat Button`, `Clicked Full Screen Visualiser Button`, `Clicked Add Chapter Button`, `Clicked Add Category Button` |
| Settings | `Clicked More Settings`, `Clicked Save for Offline in Settings`, `Clicked Make an MP3 in Settings`, `Clicked Paste Script in Settings`, `Clicked Import Transcript in Settings`, `Clicked Download Transcript in Settings`, `Clicked Delete Memo in Settings`, `Clicked Install App in Settings`, `Clicked Pad Introduction in Settings`, `Clicked Tutorial Videos in Settings`, … |
| Playlists, favourites, dialogs | `Clicked Create Playlist`, `Clicked Upload Into Playlist`, `Clicked Add Memos to Playlist`, `Clicked Delete Playlist`, `Clicked Copy All Favourites`, `Clicked Use This Script`, `Clicked Create Trigger Link` |
| Reader | `Clicked Ready to Read Button`, `Clicked Save as MP3 Button`, `Clicked Make MP3 and Send`, `Clicked New One Button`, `Clicked Edit Text Button`, `Clicked Chapters Button`, `Clicked Load YouTube Beat` |
| Play | `Clicked Read It in This Voice`, `Clicked Open in Reader`, `Clicked Save as MP3 Button`, `Clicked Save as Video Button`, `Clicked Load YouTube Beat` |
| Create | `Clicked Start Recording Button`, `Clicked Write for Me Button`, `Clicked Play Now Button`, `Clicked Make My Beat Button`, `Clicked Send Beat to MemoPad`, `Clicked Make My Track Button`, `Clicked Send to MemoPad`, `Clicked Download MP3 Button` |

The full list is in [`apps/progress-pad/memo-pad/lib/analytics.ts`](apps/progress-pad/memo-pad/lib/analytics.ts). Every click event carries `page`.

### Not tracked on purpose (to stay inside Mixpanel's free 1M events a month)
- **Player controls:** play/pause, back/forward 15s, previous/next affirmation, on every page. The Voice / Beat switch and the beat's own buttons too.
- **Display toggles:** full screen, light mode, blackout, shuffle, loop, sleep timer, show captions.
- **Buttons that only open a panel:** Settings, Voice/Beat/Speed, the phone menu (☰), the avatar menu. The choice made inside is still tracked.
- **Things the app does by itself:** adding a ticked trigger or to-do to the Done List, logging a finished memo in the Pad, automatic note tags, the safety copy of a recording in Notes › Recordings, and UNDO.
- **Clicks whose result already sends an event:** Share (→ `Shared Memo`), Play Playlist / Play My Favourites (→ `Started Playlist`), Compress (→ `Converted File`), Write for Me on Reader and Play (→ `Wrote Affirmations With AI`), Play on Reader / Play / Shared Memo (→ `Started Reading Aloud` / `Played Voice and Beat` / `Listened to Shared Memo`).

**Never trimmed:** anything a person saves, adds, changes, ticks or deletes. Every save is sent, even several in one day (for example re-rating Life Pillars later, or updating the day plan).

### Things done
| Event | When | Properties |
|---|---|---|
| `Uploaded Memo` | Audio added to the library | `duration_s`, `size_mb`, `compressed` |
| `Voice Cleaned` | Own memo saved with Optimise voice / EQ (voice_fx) | `memo_id`, `duration_s` |
| `Edited Memo` | Own memo saved from Edit memo (cuts, silence removed, chapters moved, more recorded; edit_memo) | `memo_id`, `duration_s`, `recorded_more` |
| `Played Memo` | A memo starts playing (once per memo per visit) | `memo_id`, `own`, `duration_s`, `in_playlist` |
| `Finished Memo` | A memo plays to the end | `memo_id`, `duration_s` |
| `Shared Memo` | Share link made | `memo_id`, `public`, `at` (`memo` / `chapter` / `moment`) |
| `Deleted Memo` | Memo deleted (after the undo window) | `memo_id` |
| `Saved Memo Offline` | Saved for offline listening | `memo_id` |
| `Moved Beat to Library` / `Moved Memo to Beats` | One of your own beats moved to the library as a song, or a memo turned into a beat | `memo_id` |
| `Started Playlist` / `Shared Playlist` | Playlist played or shared | `item_count` |
| `Created Transcript` | Live transcript made or captions imported | `memo_id`, `source` |
| `Converted File` | Convert or compress finished | `format`, `added_to_library` |
| `Wrote Affirmations With AI` | "Write for me" started | `count`, `tone`, `style`, `page` |
| `Started Reading Aloud` | Reader starts reading | `lines`, `voice` |
| `Played Voice and Beat` | Play page starts | — |
| `Sent PT Chat Message` | Message sent to PT chat | — |
| `Listened to Shared Memo` | Someone plays a public shared memo | `memo_id` |
| `Chose Beat` | A beat or sound is picked to play with a memo | `type` (`memopad` / `sound` / `own` / `youtube`), `beat` (only for MemoPad's own beats) |
| `Made Beat With AI` | A made beat is saved | `mood`, `seconds` |
| `Played Beat Playlist` | A beat playlist starts | `own` |
| `Created Beat Playlist` / `Edited Beat Playlist` / `Deleted Beat Playlist` | Your own beat playlist added, changed (Done pressed) or removed | `beat_count` (edited only) |
| `Loved Beat` / `Unloved Beat` | The ♡ on a beat in Mix is tapped | `beat`, `genre` |

### The Pad inside Memo Pad
`via` says how it got there: `typed` (by hand), `pt` (filed by PT), `pop_out` (Mind Sweep pop-out) or `favourite` (a line favourited while listening).

| Event | When | Properties |
|---|---|---|
| `Completed Pad Introduction` / `Skipped Pad Introduction` | Welcome guide finished or skipped | `triggers_created`, `triggers_planned`, `prompt_count`, `tutorial_on` (completed only) |
| `Added Gratitude Entry` · `Added Quote` · `Added Journal Entry` · `Added Reflection` · `Added Done List Win` | Entry saved | `on_date`, `via` |
| `Edited Pad Entry` | The words of an entry, trigger, to-do or pillar note changed | `kind` |
| `Deleted Writing Entry` | Any of the entries above deleted | — |
| `Added Mind Sweep Item` · `Completed Mind Sweep Item` · `Reopened Mind Sweep Item` | To-do added, ticked or unticked | `via` |
| `Moved Mind Sweep Item` | To-dos moved to another day | `count`, `via` |
| `Sorted Mind Sweep Item` | A to-do put in an Eisenhower box (`do` / `schedule` / `delegate` / `drop`), or taken out of one (`none`) | `box`, `via` |
| `Deleted Mind Sweep Item` | To-dos deleted | `count` |
| `Created Trigger` | New trigger saved to the library | `via` |
| `Added Triggers to Day` / `Removed Triggers From Day` | Triggers planned onto or taken off a day | `count`, `via` (added only) |
| `Added Scenario to Day` / `Removed Scenario From Day` | A routine planned onto or taken off a day | — |
| `Completed Trigger` / `Unticked Trigger` | Trigger ticked (or done again), or unticked | `on_date`, `via` |
| `Started Focus Timer` / `Finished Focus Timer` | Pomodoro timer on a trigger | `minutes` |
| `Rated Life Pillar` | One pillar rated | `pillar`, `on_date`, `via` |
| `Saved Pillar Check-In` | Six Pillars check-in saved or updated | `on_date`, `rated_count` |
| `Added Pillar Note` / `Deleted Pillar Note` | Note on a pillar added or removed | `pillar_count`, `via` (added only) |
| `Added Journal Practice` | Your own practice added to Journal | `every_day` |
| `Got Month Insights From PT` | PT reads your month in the calendar | — |
| `Created Note` / `Edited Note` / `Deleted Note` | Notes. Edited counts once each time a note is opened, because notes autosave while you type | `via` (created only; `content` = saved from Make content) |
| `Made Content` | ✦ Content turned an idea, Pad entries or a note into a script, reel, caption or LinkedIn post | `kind`, `source` (`idea` / `journal` / `note`) |
| `Started Teleprompter` | ▶ pressed in the Teleprompter | `mode` (`voice` / `auto`) |
| `Added Memory Box Note` / `Deleted Memory Box Note` | You add or remove something PT remembers | — |
| `Got Sprint Ideas From PT` / `Deleted Sprint Idea` | PT turns the Mind Sweep into sprint ideas; you remove one | `count` (ideas only) |
| `Started Sprint` / `Finished Sprint` | Micro sprint started or finished | `step_count`, `via` (started only) |
| `Saw Sign Up Prompt` | A guest saw the sign-up prompt (launch mode) | `why` |
| `Skipped Sign Up Prompt` | A guest pressed Skip on it | |
| `Saw Nudge` / `Followed Nudge` | A small card in the corner showed / its button was pressed | `kind` (`sign up` / `milestone` / `share`) |
| `Reordered Tracks` | Affirmations are dragged into a new order in the list, or reset | `change` (`Moved` / `Reset`) |
| `Opened Sign Up` | A guest pressed Sign up free on it | `from` |
| `Updated Sprint` | Sprint steps, dates, order, name or pin changed, or the sprints put in a new order | `change` |
| `Completed Sprint Step` / `Reopened Sprint Step` | Sprint step ticked or unticked | — |

---

## Setup

Put the token in `apps/progress-pad/.env.local`. Memo Pad reads the same file:

```
NEXT_PUBLIC_MIXPANEL_TOKEN=<Mixpanel → Project Settings → Project token>
```

On Vercel, set it on both projects. Without a token, nothing is sent.

To add a click event in Progress Pad, put `data-track="<What> in <Where>"` on the element. In Memo Pad, add the element's id to `CLICKS` in `src/analytics.ts`.
