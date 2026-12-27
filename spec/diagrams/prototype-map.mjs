import fs from 'node:fs';
import { esc, json } from './figures.mjs';

const here = new URL('./', import.meta.url);
export const prototypeMapCss = `
.prototype-map .pm-groups{padding:.75rem;background:var(--surface);border-radius:8px}
.prototype-map h4{margin:.7rem 0 .25rem;line-height:1.2}
.prototype-map h4+p{margin:.25rem 0 .7rem}
.prototype-map .pm-group{margin-top:1rem;padding-top:.5rem;border-top:1px solid var(--line)}
.prototype-map .pm-group>h3{margin:.5rem 0}
.prototype-map .pm-cards{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,19rem),1fr));gap:1rem}
.prototype-map article{padding:1rem;border:1px solid var(--line);border-top:4px solid var(--focus);border-radius:12px;background:var(--paper);min-width:0;scroll-margin-top:1rem;overflow-wrap:anywhere}
.prototype-map article h4:first-child{margin:0;font-size:1.1em}
.prototype-map figure{margin:.65rem 0}
.prototype-map img{display:block;max-width:100%;width:14rem;height:auto;margin-inline:auto;border:1px solid var(--line);border-radius:8px}
.prototype-map figcaption{font-size:.86rem;margin-top:.35rem}
@media print{.prototype-map article{break-inside:avoid}.prototype-map img{max-height:85mm;object-fit:contain}}
`;

export function prototypeMap({ embedded = false, review = json('prototype-review/results.json') } = {}) {
  const {groups,screens,next} = json('sources/prototype-screens.json');
  const paths = new Map(review.screens.map(s=>[s.id,s.entrance]));
  const labels = new Map(screens.map(s=>[s.id,s.label]));
  const details = id => {
    if (!labels.has(id)) throw new Error(`Unknown prototype screen: ${id}`);
    return `<a href="#screen-${id}">${esc(labels.get(id))}</a>`;
  };
  const shot = id => {
    if (!/^[a-z]+$/.test(id)) throw new Error(`Invalid prototype screen: ${id}`);
    const file = `screens/${id}.jpg`;
    const href = embedded ? `data:image/jpeg;base64,${fs.readFileSync(new URL(`prototype-review/${file}`,here)).toString('base64')}` : file;
    const img = `<img src="${href}" width="390" height="844" alt="${esc(labels.get(id))} screen in the local prototype" loading="lazy">`;
    return embedded ? img : `<a href="${href}" aria-label="Open full ${esc(labels.get(id))} screenshot">${img}</a>`;
  };
  const nav = groups.map(g=>`<a href="#prototype-${g.id}">${esc(g.label)}</a>`).join(' · ');
  const sections = groups.map(g=>`<section class="pm-group" id="prototype-${g.id}"><h3>${esc(g.label)}</h3><p>${esc(g.description)}</p><div class="pm-cards">${screens.filter(s=>s.group===g.id).map(s=>`<article id="screen-${s.id}"><h4>${esc(s.label)}</h4><code>${esc(s.id)}</code><figure>${shot(s.id)}<figcaption>${s.inspection ? 'Inspected in isolation; no working entrance in this prototype.' : 'Reached through the taps below.'}</figcaption></figure><h4>Observed entrance</h4><p>${s.inspection ? 'No connected entrance from an in-app control.' : paths.get(s.id).map(details).join(' <span aria-hidden="true">→</span> ')}</p><h4>Controls and outcomes</h4><ul>${s.actions.map(a=>`<li>${esc(a)}</li>`).join('')}</ul>${next[s.id]?.length ? `<h4>Next screens</h4><p>${next[s.id].map(details).join(' · ')}</p>` : ''}<h4>Expo comparison</h4><p>${esc(s.expo)}</p></article>`).join('')}</div></section>`).join('\n');
  const prototype = embedded ? '#ref-interactive-prototype' : '../../../apps/expo-compat/design/prototype.html';
  return `<div class="prototype-map"><p>These offline captures show sample data, not live Google actions. The prototype’s external font stylesheet was blocked during capture, so typography may differ from the online version. The entrances follow in-app taps, not the screen picker. Expo comparisons are based on source inspection, not release or parity evidence. <a href="${prototype}">Open the interactive prototype</a>.</p><nav class="pm-groups" aria-label="Prototype screen groups">${nav}</nav>${sections}</div>`;
}

export function prototypeMapAnchors() {
  const {groups,screens} = json('sources/prototype-screens.json');
  return [...groups.map(g=>`prototype-${g.id}`),...screens.map(s=>`screen-${s.id}`)];
}
