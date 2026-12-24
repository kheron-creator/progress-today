import { PlayScreen } from "@/memo-pad/components/mix-screen";
import { StartScreen } from "@/memo-pad/components/start-screen";
import { pageMetadata, pageViewport } from "@/memo-pad/lib/metadata";

import "@/memo-pad/styles/create.css";
import "@/memo-pad/styles/vbswitch.css";

export const metadata = pageMetadata(
  "Play over music · MemoPad",
  "Hear your affirmations over your favourite song and balance the volume.",
);

export const viewport = pageViewport("#000000");

export default function MixPage() {
  return (
    <>
      <PlayScreen />
      <StartScreen name="mix" />
    </>
  );
}
