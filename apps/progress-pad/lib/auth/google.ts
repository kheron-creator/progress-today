import { authRedirectTo } from "@/lib/auth/validation";
import { createClient } from "@/lib/supabase/client";

/**
 * Waits while the browser leaves for Google, so the button stays off and a second click can't start
 * another sign-in. Ends if the person comes back with the Back button, or if the page never left.
 */
export function leavingForGoogle() {
  return new Promise<void>((resolve) => {
    const done = () => {
      window.clearTimeout(timer);
      window.removeEventListener("pageshow", done);
      resolve();
    };
    const timer = window.setTimeout(done, 10_000);
    window.addEventListener("pageshow", done);
  });
}

export async function startGoogleSignIn(next: "/home" | "/onboarding" = "/home") {
  const supabase = createClient();
  const { error } = await supabase.auth.signInWithOAuth({
    provider: "google",
    options: {
      redirectTo: authRedirectTo(next),
      queryParams: {
        prompt: "select_account",
      },
    },
  });

  if (!error) await leavingForGoogle();
  return error;
}
