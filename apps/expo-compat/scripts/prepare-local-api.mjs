import { spawnSync } from 'node:child_process';
import { existsSync } from 'node:fs';
import { homedir } from 'node:os';
import { join } from 'node:path';

const sdk = process.env.ANDROID_HOME || process.env.ANDROID_SDK_ROOT || join(homedir(), 'Library/Android/sdk');
const candidate = join(sdk, 'platform-tools', process.platform === 'win32' ? 'adb.exe' : 'adb');
const adb = existsSync(candidate) ? candidate : 'adb';
const result = spawnSync(adb, ['reverse', 'tcp:4318', 'tcp:4318'], { stdio: 'inherit' });
if (result.status !== 0) throw new Error('Start the Android emulator before android:local.');
try {
  const response = await fetch('http://127.0.0.1:4318/api/local-finance', { signal: AbortSignal.timeout(3000) });
  if (response.status !== 401) throw new Error('Unexpected local service');
} catch { throw new Error('Start the synthetic backend with npm run local:api from the repository root.'); }
