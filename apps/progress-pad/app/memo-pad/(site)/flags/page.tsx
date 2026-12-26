import { StartScreen } from "@/memo-pad/components/start-screen";
import { pageMetadata, pageViewport } from "@/memo-pad/lib/metadata";

import "@/memo-pad/styles/flags.css";

export const metadata = { ...pageMetadata("Switches · MemoPad"), robots: { index: false, follow: false } };

export const viewport = pageViewport("#0c0c0f");

// Kheron's admin page: turn MemoPad's features on, off or "locked" for everyone (lib/flags-page.ts).
// Nobody else gets a link, and the database only lets admins save (memo-pad/supabase/10_memopad_flags.sql).
export default function FlagsPage() {
  return (
    <main className="ffpage" id="ffApp">
      <p className="ffmsg">Loading…</p>
      <StartScreen name="flags" />
    </main>
  );
}
