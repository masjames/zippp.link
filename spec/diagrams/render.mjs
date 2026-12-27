import fs from 'node:fs';
import { createHash } from 'node:crypto';
import { createRenderer } from '@eraserlabs/diagrams';
import { chromium } from 'playwright-core';
import { iconNames, styleEraser } from './theme.mjs';
import { manifest, renderDigest, sourceOf } from './figures.mjs';

const here = new URL('./', import.meta.url);
const local = name => new URL(name, here);
export function chromiumExecutable() {
  const paths = [process.env.CHROMIUM_PATH,
    '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
    '/usr/bin/chromium', '/usr/bin/chromium-browser', '/usr/bin/google-chrome', chromium.executablePath()];
  const executable = paths.find(p => p && fs.existsSync(p));
  if (!executable || (process.env.CHROMIUM_PATH && executable !== process.env.CHROMIUM_PATH))
    throw new Error('Set CHROMIUM_PATH to a local Chromium executable.');
  return executable;
}

function getIcons() {
  const icons = {};
  for (const [bucket, names] of Object.entries(iconNames)) for (const name of names) {
    const pkg = bucket === 'outline' ? 'lucide-static' : 'simple-icons';
    const svg = fs.readFileSync(local(`node_modules/${pkg}/icons/${name}.svg`),'utf8').replace(/^<!-- @license [^\n]* -->\s*/, '').trim();
    if (!/^<svg\s[\s\S]+<\/svg>$/.test(svg) || /<script|<foreignObject|\son\w+\s*=|(?:xlink:)?href\s*=/i.test(svg)) throw new Error(`Unsafe local artwork: ${name}`);
    icons[name] = svg.replace(/<title>[^<]*<\/title>/g,'').replace(/\s*\n\s*/g,' ');
  }
  return icons;
}

function checkGeometry(id, diagram) {
  const nodes = diagram.entities.filter(e => e.tag !== 'Group');
  const parents = new Map(diagram.entities.filter(e=>e.tag==='Group').map(e=>[e.id,e]));
  for (let i=0;i<nodes.length;i++) {
    const a=nodes[i];
    const parent = parents.get(a.containerId);
    if (parent && (a.x < parent.x || a.y < parent.y || a.x+a.width > parent.x+parent.width+1 || a.y+a.height > parent.y+parent.height+1))
      throw new Error(`${id}: ${a.id} outside ${parent.id}`);
    for (const b of nodes.slice(i+1)) {
      if (Math.min(a.x+a.width,b.x+b.width)-Math.max(a.x,b.x)>1 && Math.min(a.y+a.height,b.y+b.height)-Math.max(a.y,b.y)>1)
        throw new Error(`${id}: overlapping measured nodes ${a.id}, ${b.id}`);
    }
  }
}

export async function renderAssets() {
  const icons = getIcons();
  const renderer = await createRenderer({
    browser: async () => chromium.launch({executablePath: chromiumExecutable(), args: ['--disable-background-networking', '--proxy-server=http://127.0.0.1:9']}),
    iconLoader: async name => {
      if (!Object.hasOwn(icons,name)) throw new Error(`Unknown local icon ${name}`);
      return icons[name];
    },
    onUnknownIcon: 'error',
    deviceScaleFactor: 2,
    transparent: true,
  });
  const output = {'rendered/icons.json': JSON.stringify(icons,null,2)+'\n'};
  try {
    if (renderer.degradedFonts.length) throw new Error(`Degraded Eraser fonts: ${JSON.stringify(renderer.degradedFonts)}`);
    for (const meta of manifest.filter(m=>m.type==='eraser')) {
      const document = styleEraser(sourceOf(meta).diagram);
      const issues = (verdict) => [...(verdict.errors ?? []), ...(verdict.warnings ?? [])];
      const valid = await renderer.validate(document);
      if (!valid.ok || issues(valid).length) throw new Error(`${meta.id}: ${JSON.stringify(issues(valid))}`);
      const result = await renderer.render({...document,outputs:{png:true,json:true}});
      if (!result.ok || issues(result).length) throw new Error(`${meta.id}: ${JSON.stringify(issues(result))}`);
      checkGeometry(meta.id,result.json);
      output[meta.output] = result.png;
      console.log(`Eraser ${meta.id}: ${result.json.entities.length} nodes, ${result.json.connections.length} links, no warnings`);
    }
  } finally { await renderer.close(); }
  fs.mkdirSync(local('rendered/'),{recursive:true});
  for (const [name, content] of Object.entries(output)) fs.writeFileSync(local(name),content);
  const assets = Object.fromEntries(Object.entries(output).map(([k,value])=>[k,createHash('sha256').update(value).digest('hex')]));
  fs.writeFileSync(local('rendered/stamp.json'),JSON.stringify({inputs:renderDigest(),assets},null,2)+'\n');
}
