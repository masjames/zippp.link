import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';

const local = path => new URL(path,import.meta.url);
const read = path => readFileSync(local(path));
let paths;
export function verifySketchArtifacts() {
  const generated = JSON.parse(read('rendered/sketch-markup.json'));
  const inputs=createHash('sha256').update(read('build-sketches.mjs')).update(read('package-lock.json')).digest('hex');
  if (inputs!==generated.inputs) throw new Error('Sketch shapes are stale. Run node spec/diagrams/build-sketches.mjs.');
  paths=generated.paths;
}

const shape = (name,css='') => {
  if (!paths) verifySketchArtifacts();
  const {view,d} = paths[name];
  if (view.length!==4 || !view.every(Number.isFinite) || !d.every(p=>/^[MLCQZ0-9e.,+\-\s]+$/i.test(p))) throw new Error(`Invalid sketch path ${name}`);
  return `<svg class="sk-mark ${css}" viewBox="${view.join(' ')}" preserveAspectRatio="none" focusable="false" aria-hidden="true">${d.map(p=>`<path d="${p}" fill="none" stroke="currentColor" vector-effect="non-scaling-stroke"/>`).join('')}</svg>`;
};

export function renderSketch(source,{items,text,esc,tone}) {
  const { layout,panels,note }=source;
  if (!['compare','flow'].includes(layout) || panels.length<2 || panels.length>3) throw new Error('Sketch requires compare or flow layout and 2–3 panels');
  const rows = (values, kind) => `<dl class="sk-rows${kind==='cards'?' sk-rows-cards':''}">${items(values,'sketch rows').map(({label,value,detail,role='context'})=>`<div class="sk-row pz-${tone(role)}">${shape(kind==='cards'?'card':'line','sk-row-ink')}<dt>${text(label,'row label')}${detail?`<small>${esc(detail)}</small>`:''}</dt><dd>${text(value,'row value')}</dd></div>`).join('')}</dl>`;
  const block = b => {
    if (b.kind==='rows' || b.kind==='cards') return rows(b.rows,b.kind);
    if (b.kind==='divider') return `<div class="sk-divider">${shape('line')}<span>${text(b.label,'divider label')}</span></div>`;
    if (!['hero','field','notice','control'].includes(b.kind)) throw new Error(`Unknown sketch block ${b.kind}`);
    return `<div class="sk-block sk-${b.kind} pz-${tone(b.role??'context')}">${shape('card','sk-block-ink')}<span>${text(b.label,'block label')}</span>${b.value?`<strong>${esc(b.value)}</strong>`:''}${b.detail?`<small>${esc(b.detail)}</small>`:''}</div>`;
  };
  const panelsHtml=items(panels,'sketch panels').map(({tag,title,blocks},i)=>`<li>${i?shape('arrow','sk-arrow'):''}<span class="sk-panel-tag">${text(tag,'panel status')}</span><div class="sk-frame">${shape('frame','sk-frame-ink')}<div class="sk-title">${text(title,'panel title')}</div>${items(blocks,'panel blocks').map(block).join('')}</div></li>`).join('');
  return `<ol class="sk-panels" data-layout="${layout}" data-count="${panels.length}">${panelsHtml}</ol>${note?`<div class="sk-note">${shape('line')}<p>${esc(note)}</p></div>`:''}`;
}
