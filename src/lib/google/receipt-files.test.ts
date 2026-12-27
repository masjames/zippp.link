import test from "node:test";
import assert from "node:assert/strict";
import { findReceiptFile, uploadReceiptFile, verifyReceiptFile, type GoogleFetch } from "./receipt-files";

type F = { id: string; owner: string; mimeType: string; appProperties: Record<string, string>; trashed: boolean };
/** Minimal Drive fake: drive.file scope means each user sees only files the app created for them. */
function fakeDrive() {
  const files: F[] = [];
  const calls: string[] = [];
  let n = 0;
  const fetcher: GoogleFetch = async <T,>(url: string, init: RequestInit & { userId?: string } = {}) => {
    const owner = init.userId!;
    const u = new URL(url);
    calls.push(`${init.method ?? "GET"} ${u.pathname}`);
    const mine = files.filter((f) => f.owner === owner && !f.trashed);
    if (u.pathname === "/drive/v3/files" && (init.method ?? "GET") === "GET") {
      const query = u.searchParams.get("q")!;
      const m = /key='(\w+)' and value='([^']+)'/.exec(query)!;
      const hits = mine.filter((f) => f.appProperties[m[1]] === m[2] && (!query.includes("folder") || f.mimeType.includes("folder")));
      return { files: hits.map((f) => ({ id: f.id, webViewLink: `https://drive.test/${f.id}`, appProperties: f.appProperties, ownedByMe: true })) } as T;
    }
    if (u.pathname === "/drive/v3/files") {
      const body = JSON.parse(String(init.body));
      const f = { id: `folder${++n}xxxxxxxx`, owner, mimeType: body.mimeType, appProperties: body.appProperties, trashed: false };
      files.push(f);
      return { id: f.id } as T;
    }
    if (u.pathname === "/upload/drive/v3/files") {
      const text = new TextDecoder().decode(init.body as Uint8Array);
      const meta = JSON.parse(text.split("\r\n\r\n")[1].split("\r\n")[0]);
      const f = { id: `file${++n}xxxxxxxxxx`, owner, mimeType: "image/jpeg", appProperties: meta.appProperties, trashed: false };
      files.push(f);
      return { id: f.id, webViewLink: `https://drive.test/${f.id}` } as T;
    }
    const id = decodeURIComponent(u.pathname.split("/").pop()!);
    const f = files.find((x) => x.id === id);
    if (!f || f.owner !== owner) throw new Error("404");
    return { id: f.id, webViewLink: `https://drive.test/${f.id}`, appProperties: f.appProperties, ownedByMe: true, trashed: f.trashed } as T;
  };
  return { files, calls, fetcher };
}
const jpeg = new Uint8Array([0xff, 0xd8, 0xff, 0xe0, 1, 2, 3]);
const rid = "6f1c2b9e-1111-4aaa-8bbb-222233334444";

test("uploads once per receipt into one app folder and a retry returns the same file", async () => {
  const d = fakeDrive();
  const a = await uploadReceiptFile("test-a", rid, jpeg, d.fetcher);
  const b = await uploadReceiptFile("test-a", rid, jpeg, d.fetcher);
  assert.equal(a.fileId, b.fileId);
  assert.equal(d.files.filter((f) => f.mimeType === "image/jpeg").length, 1);
  assert.equal(d.files.filter((f) => f.mimeType.includes("folder")).length, 1);
  await uploadReceiptFile("test-a", "6f1c2b9e-1111-4aaa-8bbb-222233335555", jpeg, d.fetcher);
  assert.equal(d.files.filter((f) => f.mimeType.includes("folder")).length, 1);
});

test("rejects non-JPEG data before any Drive call", async () => {
  const d = fakeDrive();
  await assert.rejects(uploadReceiptFile("test-a", rid, new Uint8Array([1, 2, 3, 4]), d.fetcher));
  assert.deepEqual(d.calls, []);
});

test("verification requires the same user, same receipt id, and an untrashed file", async () => {
  const d = fakeDrive();
  const a = await uploadReceiptFile("test-a", rid, jpeg, d.fetcher);
  assert.ok(await verifyReceiptFile("test-a", rid, a.fileId, d.fetcher));
  assert.equal(await verifyReceiptFile("test-a", "6f1c2b9e-1111-4aaa-8bbb-999999999999", a.fileId, d.fetcher), null);
  await assert.rejects(verifyReceiptFile("test-b", rid, a.fileId, d.fetcher));
  assert.equal(await verifyReceiptFile("test-a", rid, "bad id!", d.fetcher), null);
  assert.equal(await findReceiptFile("test-b", rid, d.fetcher), null);
  d.files.find((f) => f.id === a.fileId)!.trashed = true;
  assert.equal(await verifyReceiptFile("test-a", rid, a.fileId, d.fetcher), null);
});
