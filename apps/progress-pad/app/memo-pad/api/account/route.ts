import { deleteMemoPadAccount } from "@/lib/auth/delete-memo-account";
import { fromOurSite, json } from "@/memo-pad/lib/server/request";

export const maxDuration = 60;

export async function DELETE(req: Request) {
  if (!fromOurSite(req)) return json(403, { error: "origin" });

  try {
    const result = await deleteMemoPadAccount();
    if (result === "signed-out") return json(401, { error: "sign_in" });
    if (result === "admin") return json(409, { error: "admin" });
    return json(200, { ok: true });
  } catch (error) {
    console.error("Couldn't delete an account:", error);
    return json(500, { error: "failed" });
  }
}
