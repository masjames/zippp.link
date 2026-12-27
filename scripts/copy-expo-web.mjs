#!/usr/bin/env node
import { execFileSync } from "node:child_process";
import { cpSync, existsSync, lstatSync, mkdirSync, mkdtempSync, rmSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";

const repositoryRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const publicDir = path.join(repositoryRoot, "public");
const destination = path.join(publicDir, "rn");
const connected = process.argv[2] === "--connected";
if (process.argv.length > (connected ? 3 : 2)) throw new Error("Usage: copy-expo-web.mjs [--connected]");

function assertDestination() {
  const entry = lstatSync(destination, { throwIfNoEntry: false });
  if (entry?.isSymbolicLink() || lstatSync(publicDir, { throwIfNoEntry: false })?.isSymbolicLink()) {
    throw new Error("Refusing to copy Expo output through a public or public/rn symlink.");
  }
  if (connected && entry) {
    throw new Error("Connected Web build needs a clean public/rn path. Use a fresh source copy; existing output was not changed.");
  }
}

assertDestination();
const source = connected ? mkdtempSync(path.join(os.tmpdir(), "zippp-connected-web-"))
  : path.join(repositoryRoot, "apps", "expo-compat", "dist");
try {
  if (connected) {
    const npm = process.env.npm_execpath;
    if (!npm) throw new Error("Run the connected export with npm run build:connected-web.");
    execFileSync(process.execPath, [npm, "run", "export:web", "--prefix", "apps/expo-compat", "--", "--output-dir", source], {
      cwd: repositoryRoot,
      stdio: "inherit",
      env: {
        ...process.env,
        EXPO_NO_DOTENV: "1",
        EXPO_OFFLINE: "1",
        EXPO_NO_TELEMETRY: "1",
        EXPO_PUBLIC_ZIPPP_LOCAL_API: "0",
        EXPO_PUBLIC_ZIPPP_CONNECTED: "1",
      },
    });
  }
  if (!existsSync(path.join(source, "index.html")) || (connected && !existsSync(path.join(source, "demo.html")))) {
    throw new Error("Expo Web export is incomplete; expected index.html and, for the connected build, demo.html.");
  }
  assertDestination();
  mkdirSync(publicDir, { recursive: true });
  mkdirSync(destination, { recursive: !connected });
  cpSync(source, destination, { recursive: true, force: !connected, errorOnExist: connected });
  console.log(`Copied ${connected ? "connected " : ""}Expo Web export to public/rn (generated; ignored by git).`);
} finally {
  if (connected) rmSync(source, { recursive: true, force: true });
}
