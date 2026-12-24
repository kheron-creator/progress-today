import { ReaderScreen } from "@/memo-pad/components/reader-screen";
import { StartScreen } from "@/memo-pad/components/start-screen";
import { pageMetadata, pageViewport } from "@/memo-pad/lib/metadata";

import "@/memo-pad/styles/create.css";
import "@/memo-pad/styles/vbswitch.css";

export const metadata = pageMetadata(
  "Reader · MemoPad",
  "Paste up to 1,000 affirmations, pick a voice and hear them over a lofi beat.",
);

export const viewport = pageViewport("#000000");

export default function ReaderPage() {
  return (
    <>
      <ReaderScreen />
      <StartScreen name="reader" />
    </>
  );
}
