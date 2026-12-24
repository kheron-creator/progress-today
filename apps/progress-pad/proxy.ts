import { type NextRequest } from "next/server";
import { updateSession } from "@/lib/supabase/proxy";

export async function proxy(request: NextRequest) {
  return await updateSession(request);
}

// Progress Pad's pages only. Memo Pad checks the session itself, in the browser and in its server functions.
export const config = {
  matcher: [
    "/progress-pad",
    "/progress-pad/((?!favicon.ico|mcp$|\\.well-known/|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)",
  ],
};
