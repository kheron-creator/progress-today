// Progress Today Play (public/play) reads this to join the live game channels on this site's own Supabase project.
// Only the public URL and publishable key are sent: both already ship to every browser.
export const dynamic = "force-dynamic";

export function GET() {
  return Response.json(
    {
      url: process.env.NEXT_PUBLIC_SUPABASE_URL ?? null,
      key: process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ?? null,
    },
    { headers: { "Cache-Control": "no-store" } },
  );
}
