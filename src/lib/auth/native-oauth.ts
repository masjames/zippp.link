import { createHash, randomBytes, timingSafeEqual } from "node:crypto";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";

export const NATIVE_OAUTH_COOKIE = "zippp_native_oauth";
export const NATIVE_OAUTH_TTL = 600;
const HEX_256 = /^[a-f0-9]{64}$/;
export const nativeProof = (value: unknown): value is string => typeof value === "string" && HEX_256.test(value);

type Ticket = { challenge: string; expires: number };
type Grant = { userId: string; email: string | null };

export function nativeOAuthDirectory(req: Request): string | null {
  if (process.env.NODE_ENV !== "development" || process.env.VERCEL || process.env.MOBILE_API_ENABLED !== "true" ||
      process.env.ZIPPP_LOCAL_NATIVE_OAUTH !== "1" || !process.env.ZIPPP_DATA_DIR) return null;
  const url = new URL(req.url);
  if (url.protocol !== "http:" || !["localhost", "127.0.0.1", "[::1]"].includes(url.hostname)) return null;
  return path.join(process.env.ZIPPP_DATA_DIR, "native-oauth-tickets");
}

async function read<T>(file: string): Promise<T | null> {
  try { return JSON.parse(await readFile(file, "utf8")) as T; }
  catch (error) { if ((error as NodeJS.ErrnoException).code === "ENOENT") return null; throw error; }
}

async function mark(file: string, body: unknown): Promise<boolean> {
  try { await writeFile(file, JSON.stringify(body), { flag: "wx", mode: 0o600 }); return true; }
  catch (error) { if ((error as NodeJS.ErrnoException).code === "EEXIST") return false; throw error; }
}

function ticketPath(directory: string, ticket: string): string {
  if (!nativeProof(ticket)) throw new Error("Invalid ticket");
  return path.join(directory, ticket);
}

async function currentTicket(ticket: string): Promise<Ticket | null> {
  const data = await read<Ticket>(path.join(ticket, "request"));
  return data && data.expires > Date.now() ? data : null;
}

export async function beginNativeOAuth(directory: string, challenge: string): Promise<string> {
  if (!nativeProof(challenge)) throw new Error("Invalid challenge");
  const id = randomBytes(32).toString("hex");
  await mkdir(directory, { recursive: true, mode: 0o700 });
  const ticket = ticketPath(directory, id);
  await mkdir(ticket, { mode: 0o700 });
  await mark(path.join(ticket, "request"), { challenge, expires: Date.now() + NATIVE_OAUTH_TTL * 1000 });
  return id;
}

export async function startNativeOAuth(directory: string, id: string, state: string): Promise<boolean> {
  const ticket = ticketPath(directory, id);
  if (!await currentTicket(ticket)) return false;
  return mark(path.join(ticket, "started"), state);
}

export async function canFinishNativeOAuth(directory: string, id: string, state: string): Promise<boolean> {
  const ticket = ticketPath(directory, id);
  return Boolean(await currentTicket(ticket)) && await read<string>(path.join(ticket, "started")) === state;
}

export async function finishNativeOAuth(directory: string, id: string, state: string, grant: Grant): Promise<boolean> {
  if (!await canFinishNativeOAuth(directory, id, state)) return false;
  return mark(path.join(ticketPath(directory, id), "grant"), grant);
}

export async function redeemNativeOAuth(directory: string, id: string, verifier: string): Promise<
  { kind: "invalid" } | { kind: "pending" } | { kind: "redeemed"; grant: Grant }
> {
  if (!nativeProof(verifier)) return { kind: "invalid" };
  const ticket = ticketPath(directory, id);
  const data = await currentTicket(ticket);
  const challenge = createHash("sha256").update(verifier).digest();
  if (!data || !nativeProof(data.challenge) || !timingSafeEqual(challenge, Buffer.from(data.challenge, "hex"))) return { kind: "invalid" };
  const grant = await read<Grant>(path.join(ticket, "grant"));
  if (!grant) return { kind: "pending" };
  if (!await mark(path.join(ticket, "redeemed"), true)) return { kind: "invalid" };
  return { kind: "redeemed", grant };
}
