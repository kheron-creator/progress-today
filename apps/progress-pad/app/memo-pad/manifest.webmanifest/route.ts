import type { MetadataRoute } from "next";

export const dynamic = "force-static";

const manifest: MetadataRoute.Manifest = {
  name: "MemoPad by Progress Today",
  short_name: "MemoPad",
  description: "Voice memo affirmations. Did you get the message?",
  start_url: "/memo-pad",
  scope: "/memo-pad",
  display: "standalone",
  orientation: "portrait",
  background_color: "#0c0c0f",
  theme_color: "#0c0c0f",
  icons: [192, 512].flatMap((size) =>
    (["any", "maskable"] as const).map((purpose) => ({
      src: `/memo-pad/icon-${size}.png`,
      sizes: `${size}x${size}`,
      type: "image/png",
      purpose,
    })),
  ),
};

export function GET() {
  return new Response(JSON.stringify(manifest), { headers: { "Content-Type": "application/manifest+json" } });
}
