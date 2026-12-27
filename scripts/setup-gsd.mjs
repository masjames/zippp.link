import { readFileSync } from 'node:fs';
import { spawnSync } from 'node:child_process';

const version = '1.22.0';
const runtime = process.argv[2] ?? '--pi';
if (!['--pi', '--codex'].includes(runtime)) {
  console.error('Usage: node scripts/setup-gsd.mjs [--pi|--codex]');
  process.exit(1);
}

const name = runtime.slice(2);
let installed;
try { installed = readFileSync(`.${name}/gsd-core/VERSION`, 'utf8').trim(); } catch {}
if (installed) {
  console.log(`GSD ${installed} already installed for ${name}; leaving it intact.`);
} else {
  const result = spawnSync('npm', ['exec', '--yes', '--package=node@24.22.2',
    `--package=@opengsd/gsd-core@${version}`, '--', 'gsd-core',
    runtime, '--local', '--profile=core', '--no-legacy-cleanup'], { stdio: 'inherit' });
  process.exitCode = result.status ?? 1;
}
