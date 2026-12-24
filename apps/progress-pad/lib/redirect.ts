import { redirect as nextRedirect } from "next/navigation";

import { withBasePath } from "@/lib/base-path";

/** Redirects to a Progress Pad page, written without the base path ("/login"), or to a full web address. */
export function redirect(href: string): never {
  nextRedirect(withBasePath(href));
}
