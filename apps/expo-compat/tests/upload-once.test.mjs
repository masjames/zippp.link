import assert from "node:assert/strict";
import test from "node:test";
import { uploadOnce } from "../src/upload-once.ts";

test("a retry after a refused save reuses the uploaded file", async () => {
  const cache = new Map();
  let uploads = 0;
  const upload = async () => `file-${++uploads}`;
  assert.equal(await uploadOnce(cache, "asset-1", upload), "file-1");
  // The receipt save was refused; the person picks the same photo again.
  assert.equal(await uploadOnce(cache, "asset-1", upload), "file-1");
  assert.equal(uploads, 1);
  // Once the receipt is saved the caller forgets it; a new pick uploads again.
  cache.delete("asset-1");
  assert.equal(await uploadOnce(cache, "asset-1", upload), "file-2");
  assert.equal(await uploadOnce(cache, "asset-2", upload), "file-3");
});

test("a failed upload is not remembered", async () => {
  const cache = new Map();
  let calls = 0;
  const flaky = async () => (++calls === 1 ? null : "file-ok");
  assert.equal(await uploadOnce(cache, "asset-1", flaky), null);
  assert.equal(await uploadOnce(cache, "asset-1", flaky), "file-ok");
  assert.equal(calls, 2);
});
