import type { ComponentProps } from "react";
import NextLink from "next/link";

import { withBasePath } from "@/lib/base-path";

type LinkProps = Omit<ComponentProps<typeof NextLink>, "href"> & { href: string };

/** Next's Link for Progress Pad's own pages: hrefs are written without the base path, like "/home". */
export default function Link({ href, ...props }: LinkProps) {
  return <NextLink href={withBasePath(href)} {...props} />;
}
