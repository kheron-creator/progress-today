// The six launch tracks play from clean copies that ship with the site (27 Dec 2026).
// The copies in storage are 20 chapter MP3s joined together, and the first chapter's header says the whole file is
// about 2 minutes long. iPhones believe it, so they can't reach chapters after 2:18 and captions slip.
// The clean copies have one correct header, and their timeline matches the saved caption timings (checked within 0.05 s).
// The storage files are untouched; delete an entry here to play from storage again.
import { at } from './base';
const HOSTED: Record<string, string> = {
  '2aafca62-6d1b-4621-bb8e-5c4f2670fc3c': 'clear-mind', '64e3dcd8-4dc8-46a9-aa75-02db9f08e968': 'steady-heart',
  'bc1d6889-ee66-43cb-9af5-7dbe78684629': 'work-with-purpose', '5539e93d-5b8b-4cdf-89b1-5f13516c8630': 'strong-body',
  '876b5cc1-abba-4297-96a5-dd99c8d586df': 'good-company', '03aec0ed-008a-4bd9-9449-2336ee510ca5': 'love-well',
};
export const hostedUrl = (t: { id?: string } | null | undefined) => (t?.id && HOSTED[t.id] ? at(`/audio/launch/${HOSTED[t.id]}.mp3`) : null);
