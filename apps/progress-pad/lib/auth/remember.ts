import { persistentMaxAge, REMEMBER_COOKIE } from "@progress-today/auth";

export {
  isPersistentSession,
  persistentMaxAge,
  readRememberPreference,
  REMEMBER_COOKIE,
  withoutCookieLifetime,
} from "@progress-today/auth";

export const GATE_COOKIE = "pp-gate";
export const RECOVERY_COOKIE = "pp-recovery";

export const GATE_MAX_AGE = 15;
export const RECOVERY_MAX_AGE = 30 * 60;
export const REDIRECTED_SEARCH = "redirected";

export function setRememberPreference(remember: boolean) {
  const secure = window.location.protocol === "https:" ? "; Secure" : "";

  if (remember) {
    document.cookie = `${REMEMBER_COOKIE}=1; Path=/; Max-Age=${persistentMaxAge}; SameSite=Lax${secure}`;
    return;
  }

  document.cookie = `${REMEMBER_COOKIE}=0; Path=/; Max-Age=${persistentMaxAge}; SameSite=Lax${secure}`;
}

export function clearRememberPreference() {
  const secure = window.location.protocol === "https:" ? "; Secure" : "";
  document.cookie = `${REMEMBER_COOKIE}=; Path=/; Max-Age=0; SameSite=Lax${secure}`;
}
