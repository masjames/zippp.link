import fs from 'node:fs';
import { esc } from './figures.mjs';

const root = new URL('../../',import.meta.url);
const allowlist = new Set(`
.planning/CHARTER.md
.planning/PROJECT.md
.planning/ROADMAP.md
.planning/STATE.md
.planning/phases/07-release-hardening/07-03-SUMMARY.md
.planning/phases/07-release-hardening/07-04-PLAN.md
.planning/phases/07-release-hardening/07-05-PLAN.md
.planning/phases/07-release-hardening/07-CONTEXT.md
.planning/phases/08-prototype-v1-1/08-CONTEXT.md
.planning/phases/08-prototype-v1-1/08-01-PLAN.md
.planning/v3-MILESTONE-AUDIT.md
.planning/v4-MILESTONE-AUDIT.md
apps/expo-compat/design/SCREEN-PARITY.md
apps/expo-compat/scripts/build-prototype.mjs
apps/expo-compat/src/design/brand-v3.colors.json
apps/expo-compat/src/ui/tokens.ts
src/app/api/extract/route.ts
src/components/app/draft.ts
src/lib/billing/config.ts
src/lib/extract-pipeline.ts
src/lib/ledger/commands.ts
src/lib/ledger/connected.ts
src/lib/ledger/sheet-format.ts
src/lib/review-ops.ts
src/lib/verify-receipt.ts
spec/PRD.id.md
spec/diagrams/README.md
spec/themes/03-zippp-software-factory/zippp-context-for-claude.md
spec/wording.txt`.trim().split('\n'));
const directories = new Map([
  ['apps/expo-compat/src/demo/screens/', /^(?:[A-Za-z]+Screen\.tsx|index\.ts)$/],
  ['src/lib/space/', /^(?:invite-store|ledger-store|space-store|types)\.ts$/],
]);
const htmlTitles = new Map([
  ['apps/expo-compat/design/prototype.html', {id:'ref-interactive-prototype', title:'Interactive ZIPPP prototype', lang:'en'}],
  ['apps/expo-compat/design/ZIPPP-Prototype-v1.1.html', {id:'ref-interactive-prototype-v11', title:'Interactive ZIPPP prototype v1.1', lang:'en'}],
  ['spec/PRD.id.html', {id:'ref-indonesian-prd', title:'PRD Bahasa Indonesia', lang:'id'}],
]);

function regularText(name) {
  const file = new URL(name,root);
  if (!fs.lstatSync(file).isFile() || fs.statSync(file).size > 2_000_000) throw new Error(`Not a bounded reference file: ${name}`);
  return fs.readFileSync(file,'utf8');
}
function interactiveHtml(name) {
  let html=regularText(name);
  // The annex runs only these reviewed HTML artifacts, isolated from the main document and the network.
  const embeddedFonts = name==='apps/expo-compat/design/ZIPPP-Prototype-v1.1.html' ? 'font-src data:; ' : '';
  const csp = `<meta http-equiv="Content-Security-Policy" content="default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; img-src data: blob:; ${embeddedFonts}base-uri 'none'; form-action 'none'">`;
  if (name==='apps/expo-compat/design/prototype.html') {
    html=html.replace(/<link\b[^>]*>/gi,'');
    const folder='apps/expo-compat/design/';
    for (const dependency of ['vendor/lottie_light.min.js','lottie/animations.js']) {
      const marker=`<script src="${dependency}"></script>`;
      if (!html.includes(marker)) throw new Error(`Prototype dependency changed: ${dependency}`);
      const js=regularText(folder+dependency).replace(/<\/script/gi,'<\\/script');
      html=html.replace(marker,()=>`<script>${js}</script>`);
    }
    html=html.replace('Math.min(1, (innerHeight - 64) / 844)','Math.min(1, (innerHeight - 24) / 844, (innerWidth - 16) / 390)');
    const license=regularText(folder+'vendor/lottie-web-LICENSE.md');
    if (license.includes('--')) throw new Error('Lottie license cannot be embedded as an HTML comment');
    html=html.replace('</head>',()=>`<style>body{padding:0;overflow:hidden}.stage{max-width:100%;justify-content:center}</style><!--\n${license}\n--></head>`);
  }
  if (!/<head>/i.test(html) || /<(?:link\b|script\b[^>]*\bsrc=|base\b|iframe\b)/i.test(html)) throw new Error(`Unexpected external asset or frame in embedded HTML: ${name}`);
  return html.replace(/<head>/i,`<head>${csp}`);
}

export function createReferences() {
  const refs = new Map();
  function resolve(href) {
    if (href.startsWith('#')) return href;
    if (/^(https?:|mailto:|tel:)/i.test(href)) return href; // intentional external citations, not dependencies
    const url = new URL(href,new URL('spec/PRD.md',root));
    if (!url.href.startsWith(root.href) || url.search) throw new Error(`Unsupported PRD reference: ${href}`);
    const name = decodeURIComponent(url.pathname.slice(root.pathname.length));
    if (name==='spec/diagrams/rendered/atlas.html') return url.hash || '#figure-index';
    if (name==='spec/diagrams/prototype-review/index.html') return url.hash || '#prototype-screen-map';
    if (url.hash) throw new Error(`Unrecognized PRD reference fragment: ${href}`);
    if (!allowlist.has(name) && !directories.has(name) && !htmlTitles.has(name)) throw new Error(`Not an approved PRD reference: ${name}`);
    if (!refs.has(name)) refs.set(name,htmlTitles.get(name)?.id ?? `ref-${name.toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/-$/,'')}`);
    return `#${refs.get(name)}`;
  }
  function annex(register) {
    const contents=[...refs].map(([name,id])=> {
      register(id);
      const document=htmlTitles.get(name);
      const disclosure=(label,body)=>`<details class="prd-reference"><summary>${label}</summary><div id="${id}" class="prd-reference-body"><p><code>${esc(name)}</code></p>${body}</div></details>`;
      const text=(value,lang='')=>`<pre class="code prd-reference-text" tabindex="0"${lang?` lang="${lang}"`:''}>${esc(value)}</pre>`;
      if (document) return disclosure(esc(document.title),`<p>${document.lang==='en' ? 'Interactive design reference with sample data only. No sign-in, OCR or financial writes. Uses system fonts offline.' : 'Archived companion to the canonical English PRD.'}</p><iframe class="prd-embedded prd-embedded-${document.lang}" sandbox="allow-scripts" loading="lazy" lang="${document.lang}" title="${esc(document.title)}" srcdoc="${esc(interactiveHtml(name))}"></iframe>`);
      if (directories.has(name)) {
        const files=fs.readdirSync(new URL(name,root),{withFileTypes:true}).filter(f=>f.isFile() && directories.get(name).test(f.name)).map(f=>f.name).sort();
        if (!files.length) throw new Error(`No source files in ${name}`);
        return disclosure(`<code>${esc(name)}</code>`,files.map(f=>`<details class="prd-source-file"><summary><code>${esc(f)}</code></summary>${text(regularText(name+f))}</details>`).join(''));
      }
      return disclosure(`<code>${esc(name)}</code>`,text(regularText(name),name==='spec/PRD.id.md'?'id':''));
    });
    return contents.join('\n');
  }
  return {resolve,annex};
}

export const referenceCss = `
.prd-reference,.prd-source-file,.prd-prototype-map{border:1px solid var(--line);border-radius:8px;margin:.6rem 0;background:var(--paper);min-width:0}
.prd-reference summary,.prd-source-file summary,.prd-prototype-map>summary{cursor:pointer;padding:.65rem .85rem;font-weight:700;overflow-wrap:anywhere}
.prd-reference[open]>summary,.prd-source-file[open]>summary,.prd-prototype-map[open]>summary{background:var(--surface);border-radius:7px 7px 0 0}
.prd-reference-body,.prd-prototype-map-content{padding:.6rem .85rem .85rem}
.prd-reference-text{max-height:35rem;white-space:pre-wrap;overflow-wrap:anywhere}
.prd-source-file .prd-reference-text{margin:.25rem .6rem .6rem}
.prd-embedded{width:100%;height:min(840px,85dvh);min-height:440px;background:var(--paper);border:1px solid var(--line);border-radius:8px;display:block}
.prd-embedded-en{max-width:416px;margin-inline:auto}
@media print{.prd-reference-body,.prd-prototype-map-content{display:none!important}.prd-reference,.prd-prototype-map{break-inside:avoid}}
`;
