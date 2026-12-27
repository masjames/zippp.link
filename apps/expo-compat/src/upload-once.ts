/**
 * Upload a receipt photo at most once per picked photo. The id is kept until the caller
 * forgets it (after the receipt is saved), so a retry after a refused save reuses the
 * Drive file instead of uploading a duplicate. Failed uploads are not remembered.
 */
export async function uploadOnce(cache: Map<string, string>, key: string, upload: () => Promise<string | null>): Promise<string | null> {
  const known = cache.get(key);
  if (known) return known;
  const id = await upload();
  if (id) cache.set(key, id);
  return id;
}
