import type { Metadata } from "next";

import { AccountDialogs } from "@/memo-pad/components/home/account-dialogs";
import { Chapters } from "@/memo-pad/components/home/chapters";
import { FullScreenViews } from "@/memo-pad/components/home/full-screen";
import { Library } from "@/memo-pad/components/home/library";
import { MemoDialogs } from "@/memo-pad/components/home/memo-dialogs";
import { Player } from "@/memo-pad/components/home/player";
import { PlaylistDialogs } from "@/memo-pad/components/home/playlist-dialogs";
import { SignIn } from "@/memo-pad/components/home/sign-in";
import { StartScreen } from "@/memo-pad/components/start-screen";
import { pageMetadata, pageViewport } from "@/memo-pad/lib/metadata";

import "@/memo-pad/styles/style.css";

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
      <AccountDialogs />
      <PlaylistDialogs />
      <FullScreenViews />
      <StartScreen name="home" />
    </>
  );
}
