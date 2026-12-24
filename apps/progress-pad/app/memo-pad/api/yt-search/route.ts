// YouTube search for MemoPad's beat picker. Uses the YouTube Data API (free quota) with the Vercel
// environment variable YOUTUBE_API_KEY, so the key never reaches the browser. Only embeddable videos and playlists.
import { fromOurSite, json } from '@/memo-pad/lib/server/request';

export async function GET(req: Request) {
  const key = process.env.YOUTUBE_API_KEY;
  if (!key) return json(503, { error: 'not_configured' });
  if (!fromOurSite(req)) return json(403, { error: 'origin' });
  const q = String(new URL(req.url).searchParams.get('q') || '').trim().slice(0, 100);
  if (!q) return json(400, { error: 'q' });
  const u = new URL('https://www.googleapis.com/youtube/v3/search');
  Object.entries({ part: 'snippet', q, type: 'video', videoEmbeddable: 'true', maxResults: '12', safeSearch: 'moderate', key }).forEach(([k, v]) => u.searchParams.set(k, v));
  const r = await fetch(u);
  if (!r.ok) return json(502, { error: 'youtube', status: r.status });
  const d: any = await r.json();
  const items = (d.items || []).filter(x => x.id?.videoId).map(x => ({
    id: x.id.videoId, title: x.snippet.title, channel: x.snippet.channelTitle,
    thumb: x.snippet.thumbnails?.medium?.url || x.snippet.thumbnails?.default?.url || '', live: x.snippet.liveBroadcastContent === 'live',
  }));
  return json(200, { items }, { 'Cache-Control': 's-maxage=3600' });
}
