import { ListenScreen } from "@/memo-pad/components/listen-screen";
import { StartScreen } from "@/memo-pad/components/start-screen";
import { pageMetadata, pageViewport } from "@/memo-pad/lib/metadata";

import "@/memo-pad/styles/listen.css";

export const metadata = pageMetadata(
  "Listen on MemoPad · Did you get the message?",
  "Affirmations shared from MemoPad by Progress Today. Listen and read along, no sign-up needed.",
);

export const viewport = pageViewport("#000000");

export default function ListenPage() {
  return (
    <>
      <ListenScreen />
      <StartScreen name="listen" />
    </>
  );
}
