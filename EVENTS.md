# Mixpanel events (live site)

The live site (`production`) sends events for the features people can see in MemoPad, and nothing else. Hidden features and Progress Pad's closed pages send nothing. If a hidden feature is switched on, add its events first.

| Site | Mixpanel project |
|---|---|
| Live (`production`) | **Progress Today – Production** |
| `staging` and previews | **Progress Today – Staging** (staging still has its own, older event names) |

The exact names and details are in [`packages/analytics/src/events.ts`](packages/analytics/src/events.ts). The code won't build with an event that isn't in that list.

## On every event

| Detail | Meaning |
|---|---|
| `listener` | `Guest` or `Member` (signed in) |
| `is_admin` | `true` for the team's admin accounts. Filter these out of dashboards |
| `App` | Always `Memo Pad` |

Mixpanel adds the device, browser and time itself.

- **Who:** a signed-in person is their Supabase user id. A guest is an anonymous device id, joined to the account when they sign up or sign in on that device.
- **Private:** nothing people write or name is sent: no emails, playlist names or titles of their own tracks. Tracks are named by pillar (`Pillar 1 · Mentally`), anything else is `Other`. Beats are named only if they are MemoPad's own. IP addresses aren't used, so City and Country are empty.

## Dashboard 1: Overview (what people do)

| Event | When | Details |
|---|---|---|
| `Page Viewed` | A page opens | `page`: Home, Shared Track, Sign In, Sign Up, Forgot Password, Reset Password |
| `Track Started` | A track begins. Once each time it is opened, or starts again after finishing; not on every pause and play | `track`, `track_id`, `playlist`, `from_start` (false when it carries on from last time or from a chapter) |
| `Track Progress` | Playback passes 25, 50 or 75%. Jumping past a mark doesn't count | `track`, `track_id`, `percent` |
| `Track Finished` | A track plays to the end | `track`, `track_id`, `playlist` |
| `Track Loved` / `Track Unloved` | The heart is tapped | `track`, `track_id` |
| `Track Shared` | A share link is asked for | `track`, `track_id`, `what`: Track, Chapter, Moment |
| `Shared Track Played` | Someone plays a public shared link | `track`, `track_id` |
| `Chapter Opened` | A chapter is tapped | `track`, `track_id`, `chapter` (number) |
| `Playlist Started` | A playlist, or a track inside one, is played from the list | `playlist`: The Six Pillars, Own playlist; `track_count` |
| `Playlist Created` | A new playlist is saved | `track_count` |
| `Playlist Edited` | A playlist changes | `change`: Renamed, Tracks added, Track removed, Reordered; `track_count` |
| `Playlist Deleted` | A playlist is deleted | none |
| `Playlist Shared` / `Shared Playlist Added` | A playlist link is made / opened by someone else | `track_count` |
| `Search Opened` | The library search opens (never what is typed) | none |
| `Listening Stats Opened` | The listening ring is tapped | none |
| `View Changed` | Listen time or Captions is chosen | `view` |
| `Full Screen Opened` | The full screen button | none |
| `Caption Refresh Pressed` | "Captions out of sync? Refresh the page" | `track`, `track_id` |
| `Playback Failed` | The audio could not play | `track`, `track_id` |

`playlist` is `The Six Pillars`, `Own playlist` or `None`.

**Listening minutes:** add up `seconds` on `Listened` (dashboard 3) and divide by 60.

## Dashboard 2: New user drop-off

| Event | When | Details |
|---|---|---|
| `Sign Up Prompt Seen` | The "Keep what you love" box opens | `reason`: After listening, Loving a track, Chapters, Notes, Account menu |
| `Sign Up Prompt Skipped` | It is skipped or closed | `reason` |
| `Sign Up Prompt Accepted` | Sign up or Sign in is pressed in it | `reason`, `to`: Sign Up, Sign In |
| `Sign Up Submitted` | The form is sent, or Google is opened | `method`: Password, Google |
| `Sign Up Failed` | It didn't work | `method`, `problem` (a short code) |
| `Signed Up` | The account exists | `method`, `prompt` (the reason that led here, or None) |
| `Signed In` / `Sign In Failed` | Signing in worked / didn't | `method`, `problem` (failed only) |
| `Welcome Tip Seen` | A welcome tip shows | `step` (1 to 5) |
| `Welcome Tips Skipped` / `Welcome Tips Finished` | Skip tips / Got it on the last one | `step` (skipped only) |
| `Signed Out` / `Account Deleted` | | none |

`problem` codes: `form_not_complete`, `not_opened` and `not_finished` (Google), otherwise Supabase's own code, such as `user_already_exists`.

The main path: `Page Viewed` (Home) → `Track Started` → `Track Progress` (25) → `Sign Up Prompt Seen` → `Sign Up Prompt Accepted` → `Sign Up Submitted` → `Signed Up` → `Track Started`.

## Dashboard 3: Mix (voice and beat)

| Event | When | Details |
|---|---|---|
| `Listened` | Seconds actually heard with one mix. A new one starts when the track, beat, speed or what is playing changes, and every 5 minutes. Muted or volume 0 doesn't count. Under 3 seconds isn't sent | `seconds`, `mix`: Voice and beat, Voice only, Beat only; `track`, `beat`, `genre`, `speed`, `voice_volume`, `beat_volume` (0 to 100), `playlist` |
| `Mix Opened` | The Mix tab is opened | none |
| `Genre Opened` | A genre is tapped | `genre` |
| `Beat Started` | A different beat begins | `beat`, `genre`, `how`: Picked, Next, Previous, Followed on, Starting beat, Kept from last time |
| `Beat Removed` | "No beat" is chosen | none |
| `Track Order Changed` | Affirmations are dragged into a new order in the list, or reset | `change`: Moved, Reset |
| `Beat Order Changed` | Beats are dragged into a new order, or reset | `genre`, `change`: Moved, Reset |
| `Beat Loved` / `Beat Unloved` | The ♡ on a beat in Mix is tapped | `beat`, `genre` |
| `Beat Playlist Created` | "＋ New playlist" is tapped in Mix | none |
| `Beat Playlist Edited` | A beat playlist gets a beat added or taken out, is renamed or deleted | `change`, `beat_count` |
| `Beat Ending Changed` | "When a beat ends" is changed | `then`: Repeat beat, Play on, Shuffle |
| `Deck Switched` | A record is tapped in or out | `deck`: Voice, Beat; `on` |
| `Deck Muted` | A volume knob is tapped | `deck`, `muted` |
| `Volume Changed` | A volume knob or slider is moved | `deck`, `percent` |
| `Speed Changed` | The speed is changed | `from`, `to` |
| `Line Pause Changed` | The pause between lines is changed | `seconds` |

**Beats people choose:** count `Beat Started` where `how` is `Picked`. The others start by themselves or with ⏮ ⏭.

## Not sent on purpose

Pause and play, ⏮ ⏭ on the voice, moving along a track, Hide tracks and closing windows. `Track Started`, `Beat Started` and `Listened` already show what they lead to, and leaving them out keeps the project inside Mixpanel's free 1 million events a month.

## Setup

In Vercel: `NEXT_PUBLIC_MIXPANEL_TOKEN` (one for Production, another for Preview) and `NEXT_PUBLIC_MIXPANEL_API_HOST` (`https://api-eu.mixpanel.com`, for both). They are built into the site, so a change needs a redeploy. Without a token nothing is sent.

On your own computer, leave the token out of `apps/progress-pad/.env.local`, or use the Staging one. Never the Production one.
