// Password recovery — an addition beside the kit's members files (plan 04), on the same seam.
// @wix/astro has no reset-password route (checked in 2.75.5 and 3.1.3), so this calls Wix's
// Recovery API: Send Recovery Email emails the member a link to a Wix-managed reset page, which
// returns to `redirectUrl` afterwards. Wix shows that page on the PUBLISHED site (dashboard →
// Design Site → Publish).
// docs: https://dev.wix.com/docs/api-reference/business-management/headless/recovery/send-recovery-email
import { recovery } from "@wix/identity";
import { WIX_CLIENT_ID } from "astro:env/client";
import { wixModule } from "../sdk";

const recoveryApi = wixModule(recovery);

/**
 * Wix answers 404 "Identity not found" (applicationError code -19999, observed against this site)
 * when no account uses the email. Callers treat that like a sent email, so the page never reveals
 * which addresses have accounts.
 */
function isIdentityNotFound(err: unknown): boolean {
  const e = err as { details?: { applicationError?: { code?: string } }; message?: string } | null;
  return e?.details?.applicationError?.code === "-19999" || /Identity not found/i.test(e?.message ?? "");
}

/** Email a reset link. Resolves the same whether or not an account exists; rejects only on real failures. */
export async function sendPasswordReset(email: string, redirectUrl: string): Promise<void> {
  try {
    await recoveryApi.sendRecoveryEmail(email, {
      redirect: { url: redirectUrl, clientId: WIX_CLIENT_ID },
    });
  } catch (err) {
    if (isIdentityNotFound(err)) return;
    throw err;
  }
}
