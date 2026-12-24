import { pageMetadata, pageViewport } from "@/memo-pad/lib/metadata";

import "@/memo-pad/styles/tutorials.css";

export const metadata = pageMetadata("MemoPad tutorials");

export const viewport = pageViewport("#0c0c0f");

const VIDEOS = [
  {
    file: "getting-started",
    title: "1. Getting started",
    about:
      "The introduction: pick triggers, tell MemoPad what you want to hear, meet PT. About 1 minute.",
  },
  {
    file: "pad-tour",
    title: "2. Tour of the Pad",
    about: "Every tab in the strip, from PT to Notes. About 1½ minutes.",
  },
];

export default function TutorialsPage() {
  return (
    <main>
      <a className="back" href="/memo-pad">‹ Back to MemoPad</a>
      <h1>Tutorials</h1>
      <p className="sub">Short videos to get you going with your Progress Pad.</p>
      <div className="grid">
        {VIDEOS.map(({ file, title, about }) => (
          <figure key={file}>
            <video
              controls
              playsInline
              preload="metadata"
              poster={`/memo-pad/tutorials/${file}.jpg`}
              src={`/memo-pad/tutorials/${file}.mp4`}
            />
            <figcaption>
              <b>{title}</b>
              <span>{about}</span>
            </figcaption>
          </figure>
        ))}
      </div>
    </main>
  );
}
