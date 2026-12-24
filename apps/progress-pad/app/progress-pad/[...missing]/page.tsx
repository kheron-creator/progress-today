import { notFound } from "next/navigation";

// The browser tab keeps the "Page not found" title.
export { metadata } from "../not-found";

/** Any Progress Pad address without a page of its own shows Progress Pad's "Page not found". */
export default function MissingPage() {
  notFound();
}
