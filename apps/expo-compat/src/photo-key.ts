import { File } from "expo-file-system";
import * as Crypto from "expo-crypto";

/** Content key for a picked photo: SHA-256 of its bytes. The picker hands out a new file each time, so the uri is not stable. */
export async function photoKey(uri: string): Promise<string> {
  const bytes = await new File(uri).bytes();
  const digest = await Crypto.digest(Crypto.CryptoDigestAlgorithm.SHA256, bytes);
  return Array.from(new Uint8Array(digest), (b) => b.toString(16).padStart(2, "0")).join("");
}
