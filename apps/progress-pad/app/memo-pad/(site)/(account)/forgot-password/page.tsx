import { AccountScreen } from "@/memo-pad/components/account-screen";
import { pageMetadata, pageViewport } from "@/memo-pad/lib/metadata";

import "@/memo-pad/styles/style.css";

export const metadata = pageMetadata("Forgot password · MemoPad");

export const viewport = pageViewport("#0c0c0f");

export default function Page() {
  return <AccountScreen mode="forgot" />;
}
