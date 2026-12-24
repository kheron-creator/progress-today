import { StartScreen } from "@/memo-pad/components/start-screen";
import { pageMetadata, pageViewport } from "@/memo-pad/lib/metadata";

export const metadata = pageMetadata("Mind Sweep · MemoPad");

export const viewport = pageViewport("#0c0c0f");

// lib/sweep.ts draws the whole window, because the same code also fills a Picture-in-Picture window.
export default function SweepPage() {
  return <StartScreen name="sweep" />;
}
