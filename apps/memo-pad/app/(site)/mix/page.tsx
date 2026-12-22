import { PlayScreen } from "@/components/mix-screen";
import { StartScreen } from "@/components/start-screen";
import { pageMetadata, pageViewport } from "@/lib/metadata";

import "@/styles/create.css";
import "@/styles/vbswitch.css";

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
