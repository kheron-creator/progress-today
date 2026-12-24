import { CreateScreen } from "@/memo-pad/components/create-screen";
import { StartScreen } from "@/memo-pad/components/start-screen";
import { pageMetadata, pageViewport } from "@/memo-pad/lib/metadata";

import "@/memo-pad/styles/create.css";

export const metadata = pageMetadata(
  "Create an affirmation track · MemoPad",
  "Write affirmations, turn them into speech and lay them over music. Free pilot by Progress Today.",
);

export const viewport = pageViewport("#000000");

export default function CreatePage() {
  return (
    <>
      <CreateScreen />
      <StartScreen name="create" />
    </>
  );
}
