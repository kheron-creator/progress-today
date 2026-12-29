import "server-only";

import { createClient as createPlainClient } from "@supabase/supabase-js";

import { AVATAR_BUCKET } from "@/lib/auth/avatar";
import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";

type Admin = ReturnType<typeof createAdminClient>;

const PAGE = 1000;

/** Every file in one folder. Throws if the list can't be read, so nothing is deleted on a half answer. */
async function filesIn(admin: Admin, bucket: string, folder: string) {
  const paths: string[] = [];
  for (;;) {
    const { data, error } = await admin.storage.from(bucket).list(folder, { limit: PAGE, offset: paths.length });
    if (error) throw error;
    paths.push(...data.map((file) => `${folder}/${file.name}`));
    if (data.length < PAGE) return { bucket, paths };
  }
}

/** Checks the password on a client of its own, so the person's session in the browser isn't touched. */
async function checkPassword(email: string, password: string): Promise<"right" | "wrong" | "too-many"> {
  const client = createPlainClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!,
    { auth: { persistSession: false, autoRefreshToken: false } },
  );
  const { error } = await client.auth.signInWithPassword({ email, password });
  if (!error) return "right";
  if (error.status === 429) return "too-many";
  if (error.status === 400) return "wrong";
  throw error;
}

export type DeleteRequest = { reason: string; password: string; confirm: string };
export type DeleteResult = "deleted" | "signed-out" | "admin" | "no-reason" | "not-confirmed" | "too-many";

/**
 * Deletes the signed-in person's Progress Today account: MemoPad and Progress Pad share it, and every
 * table is cleared by the database when the account goes. Recordings, note photos and the profile picture
 * are files, so they're removed here.
 *
 * They give a reason, and their password. A Google-only account has no password, so it types DELETE instead.
 */
export async function deleteMemoPadAccount({ reason, password, confirm }: DeleteRequest): Promise<DeleteResult> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return "signed-out";
  if (!reason) return "no-reason";

  if (user.email && user.identities?.some((identity) => identity.provider === "email")) {
    const result = password ? await checkPassword(user.email, password) : "wrong";
    if (result !== "right") return result === "wrong" ? "not-confirmed" : result;
  } else if (confirm.trim().toUpperCase() !== "DELETE") {
    return "not-confirmed";
  }

  const admin = createAdminClient();

  // The playlist everyone hears belongs to an admin's account, so deleting that account would empty MemoPad.
  const { data: adminRow, error: adminError } = await admin
    .from("memopad_admins" as never)
    .select("user_id")
    .eq("user_id", user.id)
    .maybeSingle();
  if (adminError) throw adminError;
  if (adminRow) return "admin";

  const files = await Promise.all([
    filesIn(admin, "memopad-audio", user.id),
    filesIn(admin, "memopad-notes", `${user.id}/notes`),
    filesIn(admin, AVATAR_BUCKET, user.id),
  ]);

  const { error } = await admin.auth.admin.deleteUser(user.id);
  if (error) throw error;

  // Kept without anything that says who it was (supabase/14_memopad_user_beats.sql). Never a reason to fail.
  const { error: notKept } = await admin.from("memopad_delete_reasons" as never).insert({ reason } as never);
  if (notKept) console.error("Account deleted, but the reason wasn't kept:", notKept.message);

  // The account is gone by now, so a file that won't go is logged for clean-up instead of reported as a failure.
  for (const { bucket, paths } of files) {
    for (let i = 0; i < paths.length; i += PAGE) {
      const { error: left } = await admin.storage.from(bucket).remove(paths.slice(i, i + PAGE));
      if (left) console.error(`Account deleted, but files are left in ${bucket}/${user.id}:`, left.message);
    }
  }

  return "deleted";
}
