"use client";

import { useState } from "react";
import { useRouter } from "@/lib/navigation";

import { clearRememberPreference } from "@/lib/auth/remember";
import { createClient } from "@/lib/supabase/client";
import { track } from "@/lib/analytics";

export function useSignOut() {
  const router = useRouter();
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string>();

  async function signOut() {
    setPending(true);
    setError(undefined);

    try {
      const supabase = createClient();
      track("Progress Pad: Signed Out");
      const { error: signOutError } = await supabase.auth.signOut();

      if (signOutError) {
        setError("Could not sign out. Please try again.");
        return;
      }

      clearRememberPreference();
      router.replace("/login");
      router.refresh();
    } catch {
      setError("Could not sign out. Please try again.");
    } finally {
      setPending(false);
    }
  }

  return { signOut, pending, error };
}
