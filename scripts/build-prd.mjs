#!/usr/bin/env node
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { atlasHtml, css as figureCss, figureAnchors, manifest, notices, renderFigure, validateManifest, verifyPrototypeArtifacts, verifyRasterArtifacts } from '../spec/diagrams/figures.mjs';

import { prototypeMap, prototypeMapAnchors, prototypeMapCss } from '../spec/diagrams/prototype-map.mjs';
import { createReferences, referenceCss } from '../spec/diagrams/prd-references.mjs';
import { verifyMockupArtifacts } from '../spec/diagrams/feedback-mockups.mjs';
import { callout, colorKey, conceptRole, emphasisRole, presentationCss, priorityRole } from '../spec/diagrams/prd-presentation.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const sourcePath = path.join(root, 'spec/PRD.md');
const outputPath = path.join(root, 'spec/PRD.html');
const source = fs.readFileSync(sourcePath, 'utf8').replace(/\r\n/g, '\n');
const atlasPath = path.join(root, 'spec/diagrams/rendered/atlas.html');
const check = process.argv.includes('--check');
const rerender = process.argv.includes('--render-diagrams');
if (check && rerender) throw new Error('--check cannot write rendered assets');
validateManifest();
if (rerender) {
  await import('../spec/diagrams/build-sketches.mjs');
  await (await import('../spec/diagrams/render.mjs')).renderAssets();
  await (await import('../spec/diagrams/mockups.mjs')).renderFeedbackMockups();
}
verifyRasterArtifacts();
verifyPrototypeArtifacts();
verifyMockupArtifacts();
const figures = new Map(manifest.map(meta => [meta.id, meta]));
const usedFigures = new Set();
const references = createReferences();
const figureLink = /^\[Figure: ([^\]]+)\]\(diagrams\/rendered\/atlas\.html#fig-([a-z0-9-]+)\)$/;

function escapeHtml(value) {
  return value.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;');
}
function slug(value) {
  return value.toLowerCase().normalize('NFKD').replace(/[\u0300-\u036f]/g, '')
    .replace(/[^\p{L}\p{N} -]/gu, '').trim().replace(/\s+/g, '-').replace(/-+/g, '-');
}
function inline(value) {
  let text = escapeHtml(value);
  text = text.replace(/`([^`]+)`/g, '<code>$1</code>');
  text = text.replace(/\[([^\]]+)\]\(([^)]+)\)/g, (_m, label, href) => {
    const target = href.trim();
    if (/^(javascript|data|vbscript):/i.test(target)) return label;
    return `<a href="${escapeHtml(references.resolve(target))}">${label}</a>`;
  });
  text = text.replace(/\*\*([^*]+)\*\*/g, (_match,label) => {
    const role = emphasisRole(label);
    const concept = conceptRole(label);
    if (role) return `<strong class="prd-emphasis pz-${role}">${label}</strong>`;
    if (concept) return `<strong class="prd-concept pz-${concept}">${label}</strong>`;
    return `<strong>${label}</strong>`;
  });
  text = text.replace(/\*([^*]+)\*/g, '<em>$1</em>');
  text = text.replace(/<code>(#[0-9a-fA-F]{6})<\/code>/g, (_m, color) => `<span class="color-value"><span class="swatch" style="--swatch:${color}" aria-hidden="true"></span><code>${color}</code></span>`);
  return text;
}
function splitTableRow(line) {
  return line.trim().replace(/^\|/, '').replace(/\|$/, '').split(/(?<!\\)\|/).map((cell) => cell.trim().replaceAll('\\|', '|'));
}
function isTableRow(line) { return /^\s*\|.*\|\s*$/.test(line); }
function isList(line) { return /^\s*(?:[-+*]|\d+\.)\s+/.test(line); }

const lines = source.split('\n');
const html = [];
const ids = new Set(['main']);
const headings = [];
function registerAnchor(id) {
  if (ids.has(id)) throw new Error(`Duplicate anchor: ${id}`);
  ids.add(id);
}
let i = 0;
let tableCount = 0;
let tocOpen = false;
let currentHeading = 'ZIPPP product requirements';
while (i < lines.length) {
  const line = lines[i];
  if (line === '<!-- prd:color-key -->') { html.push(colorKey()); i++; continue; }
  if (line === '<!-- prd:prototype-map -->') {
    for (const anchor of ['prototype-screen-map', ...prototypeMapAnchors()]) registerAnchor(anchor);
    html.push(`<details class="prd-prototype-map"><summary>Explore all 30 prototype screens</summary><div id="prototype-screen-map" class="prd-prototype-map-content">${prototypeMap({embedded:true})}</div></details>`);
    i++;
    continue;
  }
  if (!line.trim() || /^\s*<!--/.test(line)) { i++; continue; }

  const figure = line.match(figureLink);
  if (figure) {
    const [, title, id] = figure;
    const meta = figures.get(id);
    if (!meta || usedFigures.has(id) || title !== meta.title) throw new Error(`Unknown, repeated, or mismatched figure: ${id} (${title})`);
    usedFigures.add(id);
    for (const anchor of figureAnchors(meta)) registerAnchor(anchor);
    html.push(renderFigure(meta,{standalone:true}));
    i++;
    continue;
  }

  const fence = line.match(/^\s*```([\w-]*)\s*$/);
  if (fence) {
    const language = fence[1] || 'text';
    const body = [];
    i++;
    while (i < lines.length && !/^\s*```\s*$/.test(lines[i])) body.push(lines[i++]);
    if (i === lines.length) throw new Error(`Unclosed code fence at line ${i + 1}`);
    i++;
    html.push(`<figure class="code-figure"><pre class="code" tabindex="0" aria-label="${escapeHtml(`${language} code block`)}"><code>${escapeHtml(body.join('\n'))}</code></pre><figcaption>${escapeHtml(`Reference ${language} block.`)}</figcaption></figure>`);
    continue;
  }

  const heading = line.match(/^(#{1,3})\s+(.+?)\s*#*\s*$/);
  if (heading) {
    const level = heading[1].length;
    const text = heading[2].trim();
    let id = slug(text) || `section-${headings.length + 1}`;
    registerAnchor(id);
    headings.push({ id, text, level });
    currentHeading = text;
    if (text === 'Navigate this page') {
      html.push(`<nav class="toc" aria-label="Contents"><h${level} id="${id}">${inline(text)}</h${level}>`);
      tocOpen = true;
    } else {
      html.push(`<h${level} id="${id}">${inline(text)}</h${level}>`);
    }
    i++;
    continue;
  }

  if (isTableRow(line) && i + 1 < lines.length && /^\s*\|?\s*:?-{3,}/.test(lines[i + 1])) {
    const header = splitTableRow(line);
    i += 2;
    const rows = [];
    while (i < lines.length && isTableRow(lines[i])) { rows.push(splitTableRow(lines[i++])); }
    const tableLabel = `${currentHeading}, table ${++tableCount}`;
    function renderCell(value, column, cellIndex) {
      const content = inline(value);
      if (cellIndex === 0) return `<th scope="row" class="prd-row-title">${content}</th>`;
      const role = column === 'Priority' && priorityRole(value);
      return `<td>${role ? `<strong class="prd-label prd-priority pz-${role}">${content}</strong>` : content}</td>`;
    }
    html.push(`<div class="table-scroll" role="region" tabindex="0" aria-label="Scrollable table: ${escapeHtml(tableLabel)}"><table><caption class="visually-hidden">${escapeHtml(tableLabel)}</caption><thead><tr>${header.map((cell) => `<th scope="col">${inline(cell)}</th>`).join('')}</tr></thead><tbody>${rows.map((row) => `<tr>${header.map((column, cellIndex) => renderCell(row[cellIndex] ?? '', column, cellIndex)).join('')}</tr>`).join('')}</tbody></table></div>`);
    continue;
  }

  if (/^\s*>/.test(line)) {
    const quote = [];
    while (i < lines.length && /^\s*>/.test(lines[i])) quote.push(lines[i++].replace(/^\s*>\s?/, ''));
    const cue = callout(quote[0]);
    const paragraphs = quote.map((part,index) => {
      if (index !== 0 || !cue) return `<p>${inline(part)}</p>`;
      const rest = part.slice(`**${cue.lead}:**`.length).trimStart();
      return `<p><strong class="prd-label">${escapeHtml(cue.lead)}:</strong> ${inline(rest)}</p>`;
    });
    html.push(`<blockquote${cue ? ` class="prd-callout pz-${cue.role}"` : ''}>${paragraphs.join('')}</blockquote>`);
    continue;
  }

  if (isList(line)) {
    const ordered = /^\s*\d+\./.test(line);
    const tag = ordered ? 'ol' : 'ul';
    const ordinal = ordered ? Number(line.match(/^\s*(\d+)\./)[1]) : 1;
    const start = ordinal === 1 ? '' : ` start="${ordinal}"`;
    const items = [];
    while (i < lines.length && isList(lines[i]) && /^\s*\d+\./.test(lines[i]) === ordered) {
      items.push(lines[i++].replace(/^\s*(?:[-+*]|\d+\.)\s+/, ''));
    }
    html.push(`<${tag}${start}>${items.map((item) => `<li>${inline(item)}</li>`).join('')}</${tag}>`);
    if (tocOpen) {
      html.push('<p><a href="#prototype-screen-map">Prototype screen map</a> · <a href="#figure-index">Figure index</a> · <a href="#reference-library">Embedded references</a></p></nav>');
      tocOpen = false;
    }
    continue;
  }

  if (/^\s*---+\s*$/.test(line)) { html.push('<hr>'); i++; continue; }

  const paragraph = [line.trim()];
  i++;
  while (i < lines.length && lines[i].trim() && !/^#{1,3}\s/.test(lines[i]) && !/^\s*```/.test(lines[i]) && !isTableRow(lines[i]) && !isList(lines[i]) && !/^\s*>/.test(lines[i]) && !/^\s*---+\s*$/.test(lines[i]) && !figureLink.test(lines[i])) paragraph.push(lines[i++].trim());
  html.push(`<p>${inline(paragraph.join(' '))}</p>`);
}

if (usedFigures.size !== figures.size) throw new Error(`Figures not placed in Markdown: ${[...figures.keys()].filter(id => !usedFigures.has(id)).join(', ')}`);
registerAnchor('figure-index');
html.push(`<section aria-labelledby="figure-index"><h2 id="figure-index">Figure index</h2><ul>${[...usedFigures].map(id=>`<li><a href="#fig-${id}">${escapeHtml(figures.get(id).title)}</a></li>`).join('')}</ul></section>`);
registerAnchor('reference-library');
html.push(`<section aria-labelledby="reference-library"><h2 id="reference-library">Embedded reference library</h2><p>Open any entry below to read the referenced repository file at the time this PRD was generated. These are copies for offline reading, not new sources of truth. Paths inside a copy are shown as text.</p>${references.annex(registerAnchor)}</section>`);

const baseCss = `
:root{color-scheme:light;--paper:#FFFBF7;--surface:#F6F1E9;--text:#1F3529;--secondary:#4F554B;--line:#E8DFD5;--sage:#E9EDE2;--peach:#FAE9DF;--terracotta:#A64E2E;--focus:#34728F;--success:#E1EEE4;--warning:#FEF3D1;--error:#FDE4E2;--info:#E0EEF5}*{box-sizing:border-box}html{scroll-behavior:auto;scroll-padding-top:1rem}body{margin:0;background:var(--paper);color:var(--text);font:17px/1.65 system-ui,-apple-system,"Segoe UI",sans-serif}header,main,footer{width:min(76ch,calc(100% - 2rem));margin-inline:auto}header{padding:1.25rem 0 .75rem;border-bottom:2px solid var(--line);color:var(--secondary)}header p{margin:0;font-size:.9rem}main{padding:1rem 0 3rem}h1{font-size:clamp(2rem,5vw,2.6rem);line-height:1.18;max-width:20ch;margin:1.2rem 0 .6rem}h2{font-size:1.55rem;line-height:1.3;margin:2.8rem 0 .75rem;padding-top:.55rem;border-top:1px solid var(--line)}h3{font-size:1.17rem;line-height:1.4;margin:1.8rem 0 .5rem}p{margin:.6rem 0 1rem}ul,ol{padding-left:1.5rem;margin:.5rem 0 1.25rem}li{padding-left:.15rem;margin:.45rem 0}a{color:#873B20;text-decoration-thickness:.09em;text-underline-offset:.16em}a:hover{text-decoration-thickness:.16em}:focus-visible{outline:3px solid var(--focus);outline-offset:3px}code{font: .9em/1.4 ui-monospace,SFMono-Regular,Menlo,monospace;overflow-wrap:anywhere;background:#F2EEE7;padding:.08em .25em;border-radius:3px}.table-scroll{overflow:auto;max-width:100%;margin:1rem 0 1.5rem;border:1px solid var(--line);border-radius:8px;background:#fff}table{border-collapse:collapse;width:100%;font-size:.91rem;line-height:1.5}caption{padding:.55rem;text-align:left;font-weight:650}th,td{padding:.58rem .65rem;border:1px solid var(--line);text-align:left;vertical-align:top}thead th{background:var(--sage);font-weight:700}tbody tr:nth-child(even){background:#FCFAF7}.visually-hidden{position:absolute;width:1px;height:1px;padding:0;margin:-1px;overflow:hidden;clip:rect(0,0,0,0);white-space:nowrap;border:0}blockquote{margin:1rem 0;padding:.7rem 1rem;border-left:5px solid var(--terracotta);background:var(--peach);border-radius:0 7px 7px 0}blockquote p{margin:.25rem 0}hr{border:0;border-top:1px solid var(--line);margin:2rem 0}.code-figure{margin:1rem 0 1.5rem}.code,.diagram{display:block;overflow:auto;max-width:100%;margin:0;padding:1rem;border:1px solid var(--line);border-left:5px solid var(--terracotta);border-radius:7px;background:var(--surface);color:var(--text);font: .88rem/1.5 ui-monospace,SFMono-Regular,Menlo,monospace;white-space:pre;tab-size:2}.code code,.diagram code{padding:0;background:none;border-radius:0;font:inherit}.code-figure figcaption{margin-top:.35rem;color:var(--secondary);font-size:.82rem}.color-value{white-space:nowrap}.swatch{display:inline-block;width:1.1em;height:1.1em;margin-right:.28em;vertical-align:-.18em;background:var(--swatch);border:1px solid #777;border-radius:3px}.status{font-weight:700}.status-open{color:#7B2F20}.status-pass{color:#285B3E}.status-pending{color:#704700}footer{border-top:1px solid var(--line);padding:1rem 0 2rem;color:var(--secondary);font-size:.9rem}.skip{position:absolute;left:-9999px;top:0;z-index:2;background:var(--paper);padding:.6rem}.skip:focus{left:.5rem;top:.5rem}.toc{padding:1rem;background:var(--surface);border-radius:8px}.toc ul{columns:2;column-gap:2rem}.toc li{break-inside:avoid}@media(max-width:600px){body{font-size:16px}.toc ul{columns:1}.table-scroll{border-radius:4px}th,td{min-width:8rem;padding:.5rem}.code,.diagram{font-size:.78rem}}@media(prefers-reduced-motion:reduce){*,*::before,*::after{scroll-behavior:auto!important;animation-duration:.01ms!important;transition-duration:.01ms!important}}@media(forced-colors:active){a{color:LinkText}.table-scroll,.code,.diagram{border:1px solid CanvasText}}@media print{body{font-size:11pt;background:white;color:black}header,main,footer{width:100%}a{color:inherit;text-decoration:underline}h2{break-before:page}.table-scroll{overflow:visible;border:0}table{font-size:9pt}.code,.diagram{white-space:pre-wrap;overflow-wrap:anywhere}.skip{display:none}}
`;

const document = `<!doctype html>
${notices()}
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="description" content="Accessible ZIPPP product requirements: user needs, journeys, system behavior, data rules, and release evidence.">
<title>ZIPPP product requirements</title>
<style>${baseCss}${figureCss()}${prototypeMapCss}${referenceCss}${presentationCss}</style>
</head>
<body>
<a class="skip" href="#main">Skip to main content</a>
<header><p>ZIPPP · Product requirements · First-release scope</p></header>
<main id="main">
${html.join('\n')}
</main>
<footer><p>Generated from <code>spec/PRD.md</code> by <code>node scripts/build-prd.mjs</code>. The prototype, fixtures, development evidence, and release approval are distinct.</p></footer>
</body>
</html>
`;

const atlas = atlasHtml(baseCss);

// Guard against missing/duplicate anchors and unresolved repository-relative links.
const seen = new Set();
for (const match of document.matchAll(/\bid="([^"]+)"/g)) {
  const id = match[1];
  if (!ids.has(id) || seen.has(id)) throw new Error(`Unexpected or duplicate generated ID: ${id}`);
  seen.add(id);
}
if (seen.size !== ids.size) throw new Error(`Missing generated anchors: ${[...ids].filter(id => !seen.has(id)).join(', ')}`);
for (const match of document.matchAll(/href="([^"]+)"/g)) {
  const href = match[1];
  if (href.startsWith('#')) {
    if (!ids.has(decodeURIComponent(href.slice(1)))) throw new Error(`Broken local anchor: ${href}`);
    continue;
  }
  if (/^(?:https?:|mailto:|tel:)/i.test(href)) continue;
  throw new Error(`PRD depends on a separate local file: ${href}`);
}
if (!document.includes('<html lang="en">') || !document.includes('id="main"') || !document.includes('Skip to main content')) throw new Error('Accessibility shell check failed');
if (/<script\b|<link\b/i.test(document + atlas)) throw new Error('The PRD and atlas shells must not load scripts or external stylesheets');
for (const [,src] of document.matchAll(/<img\b[^>]*\bsrc="([^"]+)"/g)) if (!src.startsWith('data:image/')) throw new Error(`Nonembedded image: ${src}`);
for (const [frame] of document.matchAll(/<iframe\b[^>]*>/g)) if (!frame.includes(' sandbox="allow-scripts"') || !frame.includes(' srcdoc="') || /\ssrc=/.test(frame)) throw new Error('Nonembedded or unsandboxed reference frame');

const artifacts = [[outputPath, document], [atlasPath, atlas]];
if (check) {
  const stale = artifacts.filter(([name, content]) => !fs.existsSync(name) || fs.readFileSync(name, 'utf8') !== content);
  if (stale.length) {
    console.error(`${stale.map(([name]) => path.relative(root,name)).join(', ')} out of date. Run: node scripts/build-prd.mjs`);
    process.exitCode = 1;
  } else {
    console.log(`PRD and atlas are current (${headings.length} headings, ${ids.size} unique anchors, ${usedFigures.size} figures).`);
  }
} else {
  for (const [name, content] of artifacts) fs.writeFileSync(name, content);
  console.log(`Generated PRD and atlas (${headings.length} headings, ${ids.size} unique anchors, ${usedFigures.size} figures).`);
}
