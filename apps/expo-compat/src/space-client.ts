import { connectedHeaders, ledgerBaseUrl } from "./connected-session";

/** Shared Spaces API. Web uses the same-origin cookie; native adds the device bearer. */
export type SpaceSummary = { id: string; display_name: string; role: "owner" | "member"; member_count: number };
export type SpaceMember = { user_id: string; email: string | null; role: "owner" | "member"; joined_at: number };
export type SpaceDetail = { id: string; display_name: string; owner_user_id: string; viewer_user_id: string; role: "owner" | "member"; members: SpaceMember[] };
export type SpaceItem = { id: string; kind: "asset" | "goal"; name: string; amount: number; progress: number | null; note: string | null };
export type SpaceItemInput = { kind: "asset" | "goal"; name: string; amount: number; progress?: number; note: string | null };
type Reply = { status: number; body: Record<string, unknown> };

const origin = ledgerBaseUrl.replace(/\/api\/ledger$/, "");
const id = (value: string) => encodeURIComponent(value);

async function call(path: string, init: RequestInit = {}): Promise<Reply> {
  const headers = { ...(await connectedHeaders()), ...(init.body ? { "Content-Type": "application/json" } : {}) };
  const response = await fetch(`${origin}${path}`, { cache: "no-store", ...init, headers });
  const body = await response.json().catch(() => ({})) as Record<string, unknown>;
  return { status: response.status, body };
}
/** Throws the server code (or REQUEST_FAILED) unless the reply is ok. */
async function ok(path: string, init?: RequestInit): Promise<Record<string, unknown>> {
  const reply = await call(path, init);
  if (reply.status >= 400 || reply.body.ok !== true) throw new Error(typeof reply.body.code === "string" ? reply.body.code : "REQUEST_FAILED");
  return reply.body;
}
const json = (method: string, body?: unknown): RequestInit => ({ method, body: body === undefined ? undefined : JSON.stringify(body) });

export const spaceClient = {
  list: async () => ((await ok("/api/spaces")).spaces ?? []) as SpaceSummary[],
  create: async (displayName: string) => (await ok("/api/spaces", json("POST", { display_name: displayName }))).space as SpaceSummary,
  detail: async (spaceId: string) => (await ok(`/api/spaces/${id(spaceId)}`)).space as SpaceDetail,
  items: async (spaceId: string) => ((await ok(`/api/spaces/${id(spaceId)}/assets`)).items ?? []) as SpaceItem[],
  saveItem: (spaceId: string, input: SpaceItemInput, itemId?: string) =>
    ok(itemId ? `/api/spaces/${id(spaceId)}/assets/${id(itemId)}` : `/api/spaces/${id(spaceId)}/assets`, json(itemId ? "PATCH" : "POST", input)),
  archiveItem: (spaceId: string, itemId: string) => ok(`/api/spaces/${id(spaceId)}/assets/${id(itemId)}`, json("DELETE")),
  removeMember: (spaceId: string, userId: string) => ok(`/api/spaces/${id(spaceId)}/members/${id(userId)}`, json("DELETE")),
  leave: (spaceId: string) => ok(`/api/spaces/${id(spaceId)}/leave`, json("POST")),
  invite: async (spaceId: string, email: string) => {
    const body = await ok(`/api/spaces/${id(spaceId)}/invite`, json("POST", { email }));
    return { path: String(body.path ?? ""), emailed: body.emailed === true };
  },
  previewInvite: async (code: string) => (await call(`/api/spaces/join?code=${id(code)}`)).body,
  join: (code: string) => call("/api/spaces/join", json("POST", { code })),
};
