// One-off (27 Dec 2026): the six launch tracks were saved as 20 chapter MP3s joined together, and the first chapter's
// header says the whole file is about 2 minutes long. iPhones believe it (chapter taps land in the wrong place, captions slip).
// Clean copies with one correct header sit on a temporary GitHub branch. Kheron's account (the owner) sees one button that
// copies them into its own storage folder and points the tracks at them. The old files stay, so it can be undone.
import { supabase, BUCKET, TABLE } from './cloud';

const OWNER = 'be936802-c0c3-4abf-b40e-6bf32cf44055';
const SRC = 'https://raw.githubusercontent.com/kheron-creator/progress-today/tmp-clean-audio/';
const FILES: [string, string][] = [
  ['clear-mind', '2aafca62-6d1b-4621-bb8e-5c4f2670fc3c'], ['steady-heart', '64e3dcd8-4dc8-46a9-aa75-02db9f08e968'],
  ['work-with-purpose', 'bc1d6889-ee66-43cb-9af5-7dbe78684629'], ['strong-body', '5539e93d-5b8b-4cdf-89b1-5f13516c8630'],
  ['good-company', '876b5cc1-abba-4297-96a5-dd99c8d586df'], ['love-well', '03aec0ed-008a-4bd9-9449-2336ee510ca5'],
];
const pathOf = (slug: string) => `${OWNER}/${slug}-clean.mp3`;

export async function offerAudioFix(u: any, done: () => void) {
  if (!u || u.guest || u.id !== OWNER || document.getElementById('audioFix')) return;
  const { data } = await supabase.from(TABLE).select('id,audio_path').in('id', FILES.map(f => f[1]));
  const todo = FILES.filter(([slug, id]) => { const r = (data || []).find((x: any) => x.id === id); return r && r.audio_path !== pathOf(slug); });
  if (!todo.length) return;
  const b = document.createElement('button'); b.id = 'audioFix'; b.type = 'button';
  b.textContent = '🔧 Fix iPhone audio for the six tracks';
  b.style.cssText = 'position:fixed;left:50%;bottom:calc(16px + env(safe-area-inset-bottom));transform:translateX(-50%);z-index:9999;padding:12px 18px;border-radius:999px;border:0;background:#fff;color:#111;font:600 15px system-ui;box-shadow:0 4px 20px rgba(0,0,0,.35)';
  document.body.appendChild(b);
  b.onclick = async () => {
    b.disabled = true; let n = 0;
    try {
      for (const [slug, id] of todo) {
        b.textContent = `Fixing ${n + 1} of ${todo.length}… keep this page open`;
        const r = await fetch(SRC + slug + '.mp3'); if (!r.ok) throw new Error(`download ${slug} ${r.status}`);
        const blob = await r.blob(); if (blob.size < 1e6) throw new Error(`download ${slug} too small`);
        const up = await supabase.storage.from(BUCKET).upload(pathOf(slug), blob, { contentType: 'audio/mpeg', upsert: false });
        if (up.error && !/exist|duplicate/i.test(up.error.message || '')) throw up.error; // already there from an earlier try: fine
        const { error } = await supabase.from(TABLE).update({ audio_path: pathOf(slug) }).eq('id', id); if (error) throw error;
        n++;
      }
      b.textContent = '✓ Fixed. Reloading…'; setTimeout(() => { done(); location.reload(); }, 1500);
    } catch (e: any) { b.disabled = false; b.textContent = `Stopped after ${n}: ${e?.message || e}. Tap to try again`; }
  };
}
