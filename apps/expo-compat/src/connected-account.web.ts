async function post(path: string, init: RequestInit = {}) {
  const response = await fetch(path, { method: "POST", credentials: "same-origin", ...init });
  return { status: response.status, body: await response.json().catch(() => ({})) as Record<string, unknown> };
}

export async function disconnectLedger(): Promise<boolean> {
  const { status, body } = await post("/api/sheets/disconnect");
  return status === 200 && body.ok === true;
}

export async function signOutConnected(): Promise<boolean> {
  const { status, body } = await post("/api/auth/logout");
  return status === 200 && body.ok === true;
}

/** Web: the receipt id is a fresh UUID; the server binds the file to the signed-in user. */
export async function uploadReceiptPhoto(uri: string): Promise<string | null> {
  const blob = await (await fetch(uri)).blob();
  if (blob.type && blob.type !== "image/jpeg") return null;
  const res = await post(`/api/receipts/file?receiptId=${encodeURIComponent(crypto.randomUUID())}`, { headers: { "Content-Type": "image/jpeg" }, body: blob });
  return res.status === 200 && typeof res.body.fileId === "string" ? res.body.fileId : null;
}
