/** Content key for a picked photo on web: SHA-256 of the file behind the blob URL. */
export async function photoKey(uri: string): Promise<string> {
  const bytes = await (await fetch(uri)).arrayBuffer();
  const digest = await crypto.subtle.digest("SHA-256", bytes);
  return Array.from(new Uint8Array(digest), (b) => b.toString(16).padStart(2, "0")).join("");
}
