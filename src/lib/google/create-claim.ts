import { createHash } from "node:crypto";
import path from "node:path";
import { billingConfigured, command as upstash } from "@/lib/billing/redis";
import { claimLocalSheetCreate, type LocalCreateClaim } from "./local-sheet-create";

/**
 * "Create this Sheet once" for a user. A claim is taken before calling Google and is never released on
 * an uncertain result, so a lost response can't create a second workbook.
 * - Durable store (Upstash) configured: atomic SET NX, shared by every server instance.
 * - Development or tests without one: the private file claim under ZIPPP_DATA_DIR.
 * - Deployed without a durable store: null. The caller refuses to create (fail closed).
 */
export type CreateClaim = LocalCreateClaim;
type Command = (args: unknown[]) => Promise<unknown>;

let commandOverride: Command | null = null;
/** Test hook: route Upstash commands to a fake. */
export function setCreateClaimCommand(fake: Command | null): void { commandOverride = fake; }

const PENDING = "pending";
const DONE = "done:";
const claimKey = (owner: string, title: string) =>
  `zippp:sheet-create:v1:${createHash("sha256").update(JSON.stringify([owner, title.toLowerCase()])).digest("hex")}`;

function deployed(): boolean {
  return process.env.NODE_ENV === "production" || Boolean(process.env.VERCEL);
}

export async function claimSheetCreate(owner: string, title: string): Promise<CreateClaim | null> {
  const run = commandOverride ?? (billingConfigured() ? upstash : null);
  if (run) {
    const key = claimKey(owner, title);
    if (await run(["SET", key, PENDING, "NX"]) === "OK") {
      return {
        kind: "claimed",
        async complete(id) { await run(["SET", key, `${DONE}${id}`, "XX"]); },
        async releaseBeforeCreate() { await run(["DEL", key]); },
      };
    }
    const stored = await run(["GET", key]);
    if (typeof stored === "string" && stored.startsWith(DONE) && stored.length > DONE.length) return { kind: "completed", spreadsheetId: stored.slice(DONE.length) };
    // Pending or unreadable is ambiguous, never permission to create again.
    return { kind: "pending" };
  }
  if (deployed()) return null;
  const dir = path.join(process.env.ZIPPP_DATA_DIR || path.join(process.cwd(), ".data"), "ledger-create-claims");
  return claimLocalSheetCreate(dir, owner, title);
}
