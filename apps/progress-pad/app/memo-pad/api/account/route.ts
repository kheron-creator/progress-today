import { deleteMemoPadAccount } from "@/lib/auth/delete-memo-account";
import { fromOurSite, json, readBody } from "@/memo-pad/lib/server/request";

export const maxDuration = 60;

const STATUS = {
  deleted: 200,
  "signed-out": 401,
  "not-confirmed": 403,
  admin: 409,
  "no-reason": 400,
  "too-many": 429,
} as const;

export async function DELETE(req: Request) {
  if (!fromOurSite(req)) return json(400, { error: "origin" });

  const body = await readBody(req);
  const text = (value: unknown) => (typeof value === "string" ? value : "");

  try {
    const result = await deleteMemoPadAccount({
      reason: text(body?.reason).trim().slice(0, 1000),
      password: text(body?.password),
      confirm: text(body?.confirm),
    });
    return json(STATUS[result], result === "deleted" ? { ok: true } : { error: result });
  } catch (error) {
    console.error("Couldn't delete an account:", error);
    return json(500, { error: "failed" });
  }
}
