import type { ReactNode } from "react";

import { Document } from "@/components/document";

// The Reader's styles hang off a class on <body>, so it has its own layout.
export default function ReaderLayout({ children }: { children: ReactNode }) {
  return <Document bodyClass="rd">{children}</Document>;
}
