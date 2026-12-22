import type { Metadata } from "next";

import { Chapters } from "@/components/home/chapters";
import { FullScreenViews } from "@/components/home/full-screen";
import { Library } from "@/components/home/library";
import { MemoDialogs } from "@/components/home/memo-dialogs";
import { Player } from "@/components/home/player";
import { PlaylistDialogs } from "@/components/home/playlist-dialogs";
import { SignIn } from "@/components/home/sign-in";
import { StartScreen } from "@/components/start-screen";
import { pageMetadata, pageViewport } from "@/lib/metadata";

import "@/styles/style.css";

export const metadata: Metadata = {
  ...pageMetadata(
    "MemoPad · Did you get the message?",
    "MemoPad by Progress Today: your voice memo affirmations, with a waveform, chapters and a live transcript.",
  ),
  appleWebApp: { capable: true, title: "MemoPad", statusBarStyle: "black-translucent" },
  other: { "apple-mobile-web-app-capable": "yes" },
};

export const viewport = pageViewport("#0c0c0f");

export default function HomePage() {
  return (
    <>
      <SignIn />
      <div className="app" id="app" hidden>
        <Library />
        <Player />
        <Chapters />
      </div>
      <MemoDialogs />
      <PlaylistDialogs />
      <FullScreenViews />
      <StartScreen name="home" />
    </>
  );
}
