"use client";

import { useEffect, useState, type SubmitEvent } from "react";

import { GoogleMark } from "@/components/auth/google-mark";
import { leavingForGoogle } from "@/lib/auth/google";
import { MEMO_AUTH, safeMemoNext, withMemoNext } from "@/lib/auth/memo-next";
import { setRememberPreference } from "@/lib/auth/remember";
import {
  confirmPasswordError,
  emailError,
  expiredLinkMessage,
  formString,
  mapAuthError,
  nameError,
  passwordError,
} from "@/lib/auth/validation";
import { createClient } from "@/lib/supabase/client";

type Mode = "signin" | "signup" | "forgot" | "reset";

const TEXT: Record<Mode, { lead: string; button: string }> = {
  signin: { lead: "Sign in to carry on listening.", button: "SIGN IN" },
  signup: { lead: "Create your free account.", button: "SIGN UP FREE" },
  forgot: { lead: "Enter your email and we'll send you a link to set a new password.", button: "SEND THE LINK" },
  reset: { lead: "Choose a new password.", button: "SAVE PASSWORD" },
};

const LINK_ERRORS: Record<string, string> = {
  link: "That link has expired or was opened in a different browser. If you were confirming your email, just sign in.",
  auth: "That didn't work. Please try again.",
};

const tryAgain = "Something went wrong. Please try again.";
const callback = (next: string) => `${window.location.origin}${withMemoNext(MEMO_AUTH.callback, next)}`;

/** MemoPad's own sign in, sign up, forgotten password and new password pages. */
export function AccountScreen({ mode }: { mode: Mode }) {
  const [next, setNext] = useState("/memo-pad");
  const [ready, setReady] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [sentTo, setSentTo] = useState("");
  const [note, setNote] = useState("");

  useEffect(() => {
    void import("@/memo-pad/lib/analytics").then((m) => m.startAnalytics(mode));
    const query = new URLSearchParams(window.location.search);
    const target = safeMemoNext(query.get("next"));
    const expired = window.location.hash.includes("otp_expired");
    void createClient()
      .auth.getSession()
      .then(({ data }) => {
        if (data.session && (mode === "signin" || mode === "signup")) {
          window.location.replace(target);
          return;
        }
        if (!data.session && mode === "reset") {
          window.location.replace(`${MEMO_AUTH.forgot}?error=link`);
          return;
        }
        // an expired email link says so after the #, which only the browser sees
        const problem = expired ? "link" : query.get("error");
        setNext(target);
        setError(problem ? (mode === "forgot" ? expiredLinkMessage : (LINK_ERRORS[problem] ?? "")) : "");
        setReady(true);
      });
  }, [mode]);

  async function run(action: () => Promise<string | undefined>) {
    setBusy(true);
    setError("");
    setNote("");
    try {
      setError((await action()) ?? "");
    } catch {
      setError(tryAgain);
    } finally {
      setBusy(false);
    }
  }

  async function submit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const name = formString(form, "name");
    const email = formString(form, "email");
    const password = formString(form, "password");

    const problem =
      (mode === "signup" && nameError(name)) ||
      (mode !== "reset" && emailError(email)) ||
      (mode === "signin" && !password && "Enter a password.") ||
      ((mode === "signup" || mode === "reset") && passwordError(password)) ||
      (mode === "reset" && confirmPasswordError(password, formString(form, "confirm"))) ||
      (mode === "signup" && form.get("terms") !== "on" && "Agree to the Terms & Conditions to continue.");
    // the result only, for Mixpanel: a short code for what went wrong, never what was typed
    const { signedIn, signedUp, track } = await import("@/memo-pad/lib/analytics");
    const stopped = (code = "unknown") => {
      if (mode === "signup") track("Sign Up Failed", { method: "Password", problem: code });
      else if (mode === "signin") track("Sign In Failed", { method: "Password", problem: code });
    };
    if (problem) {
      setError(problem);
      stopped("form_not_complete");
      return;
    }
    const { auth } = createClient();

    await run(async () => {
      if (mode === "signin") {
        const remember = form.get("remember") === "on";
        setRememberPreference(remember);
        const { error: failed } = await auth.signInWithPassword({ email, password });
        if (failed) {
          stopped(failed.code);
          return mapAuthError(failed).message;
        }
        signedIn("Password");
        window.location.replace(next);
      } else if (mode === "signup") {
        setRememberPreference(true);
        track("Sign Up Submitted", { method: "Password" });
        const { data, error: failed } = await auth.signUp({
          email,
          password,
          options: { data: { full_name: name }, emailRedirectTo: callback(next) },
        });
        if (failed) {
          stopped(failed.code);
          return mapAuthError(failed).message;
        }
        signedUp("Password");
        if (data.session) window.location.replace(next);
        else setSentTo(email);
      } else if (mode === "forgot") {
        const { error: failed } = await auth.resetPasswordForEmail(email, { redirectTo: callback(MEMO_AUTH.reset) });
        if (failed) return mapAuthError(failed).message;
        setSentTo(email);
      } else {
        const { error: failed } = await auth.updateUser({ password });
        if (failed) return mapAuthError(failed).message;
        window.location.replace("/memo-pad");
      }
    });
  }

  const google = () =>
    run(async () => {
      const { googleFailed, leavingToGoogle } = await import("@/memo-pad/lib/analytics");
      setRememberPreference(true);
      leavingToGoogle(mode === "signup" ? "signup" : "signin");
      const { error: failed } = await createClient().auth.signInWithOAuth({
        provider: "google",
        options: { redirectTo: callback(next), queryParams: { prompt: "select_account" } },
      });
      if (failed) {
        googleFailed("not_opened");
        return mapAuthError(failed).message;
      }
      await leavingForGoogle();
    });

  const resend = () =>
    run(async () => {
      const { auth } = createClient();
      const { error: failed } =
        mode === "signup"
          ? await auth.resend({ type: "signup", email: sentTo, options: { emailRedirectTo: callback(next) } })
          : await auth.resetPasswordForEmail(sentTo, { redirectTo: callback(MEMO_AUTH.reset) });
      if (failed) return mapAuthError(failed).message;
      setNote("Sent again.");
    });

  const off = busy || !ready;
  const newPassword = mode === "signup" || mode === "reset";

  return (
    <main className="auth">
      <div className="authbox">
        <img className="authlogo" src="/memo-pad/logo.png" alt="Progress Today" />
        <h1>MemoPad</h1>
        <p className="tag">Did you get the message?</p>
        {sentTo ? (
          <>
            <p className="lead" role="status">
              Check your inbox. We sent a {mode === "signup" ? "confirmation" : "password"} link to {sentTo}.
            </p>
            <button type="button" className="pill" onClick={resend} disabled={busy}>SEND IT AGAIN</button>
          </>
        ) : (
          <>
            <p className="lead">{TEXT[mode].lead}</p>
            <form noValidate onSubmit={submit}>
              {mode === "signup" && (
                <input name="name" type="text" autoComplete="name" placeholder="Full name" aria-label="Full name" disabled={off} />
              )}
              {mode !== "reset" && (
                <input name="email" type="email" autoComplete="email" placeholder="Email" aria-label="Email" disabled={off} />
              )}
              {mode !== "forgot" && (
                <input
                  name="password"
                  type="password"
                  autoComplete={newPassword ? "new-password" : "current-password"}
                  placeholder={mode === "reset" ? "New password" : "Password"}
                  aria-label={mode === "reset" ? "New password" : "Password"}
                  disabled={off}
                />
              )}
              {mode === "reset" && (
                <input name="confirm" type="password" autoComplete="new-password" placeholder="Same password again" aria-label="Same password again" disabled={off} />
              )}
              {mode === "signin" && (
                <label className="authcheck"><input name="remember" type="checkbox" defaultChecked disabled={off} /> Remember me</label>
              )}
              {mode === "signup" && (
                <label className="authcheck"><input name="terms" type="checkbox" disabled={off} /> I agree to the Terms &amp; Conditions</label>
              )}
              <button type="submit" className="pill" disabled={off}>{TEXT[mode].button}</button>
            </form>
            {(mode === "signin" || mode === "signup") && (
              <>
                <div className="or">or</div>
                <button type="button" className="google" onClick={google} disabled={off}>
                  <GoogleMark className="gmark" /> {mode === "signup" ? "Sign up with Google" : "Sign in with Google"}
                </button>
              </>
            )}
          </>
        )}
        <p className={note && !error ? "authmsg ok" : "authmsg"} role="alert">{error || note}</p>
        {mode === "signin" && (
          <p className="small">
            No account yet? <a href={withMemoNext(MEMO_AUTH.signup, next)}>Create one</a> · <a href={MEMO_AUTH.forgot}>Forgot password?</a>
          </p>
        )}
        {mode !== "signin" && (
          <p className="small">Already have an account? <a href={withMemoNext(MEMO_AUTH.signin, next)}>Sign in</a></p>
        )}
      </div>
    </main>
  );
}
