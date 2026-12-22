import { ReaderScreen } from "@/components/reader-screen";
import { StartScreen } from "@/components/start-screen";
import { pageMetadata, pageViewport } from "@/lib/metadata";

import "@/styles/create.css";
import "@/styles/vbswitch.css";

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
