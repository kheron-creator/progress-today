import { ListenScreen } from "@/components/listen-screen";
import { StartScreen } from "@/components/start-screen";
import { pageMetadata, pageViewport } from "@/lib/metadata";

import "@/styles/listen.css";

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
