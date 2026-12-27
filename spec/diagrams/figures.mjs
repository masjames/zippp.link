import fs from 'node:fs';
import { createHash } from 'node:crypto';
import { iconNames, themeCss, palette } from './theme.mjs';
import { renderFeedbackMockup } from './feedback-mockups.mjs';

const folder = new URL('./', import.meta.url);
const file = name => new URL(name, folder);
export const json = name => JSON.parse(fs.readFileSync(file(name), 'utf8'));
export const manifest = json('manifest.json');
const sourceCache = new Map();
export function sourceOf({source, id}) {
  if (!/^sources\/[a-z-]+\.json$/.test(source)) throw new Error(`Invalid source path for ${id}`);
  if (!sourceCache.has(source)) sourceCache.set(source, json(source));
  const result = sourceCache.get(source)[id];
  if (!result) throw new Error(`Missing ${id} in ${source}`);
  return result;
}
export const esc = value => String(value).replace(/[&<>"']/g, c => ({'&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;'}[c]));
const list = (values, render, tag = 'ol', css = '') => `<${tag} class="${css}">${values.map((v,i) => `<li>${render(v,i)}</li>`).join('')}</${tag}>`;
const assert = (pass, message) => { if (!pass) throw new Error(message); };
const text = (value, field) => { assert(typeof value === 'string' && value.trim(), `Missing ${field}`); return esc(value); };
const items = (value, field) => { assert(Array.isArray(value) && value.length, `Empty ${field}`); return value; };
const allowedIcons = [...iconNames.outline, ...iconNames.brands];
const tone = role => { assert(Object.hasOwn(palette, role), `Unknown role: ${role}`); return role; };
let icons;
function svg(name) {
  assert(allowedIcons.includes(name), `Unknown icon: ${name}`);
  icons ??= json('rendered/icons.json');
  const markup = icons[name];
  assert(markup, `Missing local icon: ${name}`);
  return markup.replace('<svg ', '<svg aria-hidden="true" focusable="false" ');
}
const icon = name => `<span class="pz-icon">${svg(name)}</span>`;
const link = ({label, target}) => {
  assert(/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(target), `Invalid link target: ${target}`);
  return `<a href="#${target}">${text(label,'link label')}</a>`;
};
const links = (refs = []) => [...new Map(refs.map(ref => [`${ref.target}:${ref.label}`,ref])).values()].map(link).join(' <span aria-hidden="true">·</span> ');

const card = ({ title, role, glyph, label, body, refs, metric }) =>
  `<div class="pz-card pz-${tone(role)}">${glyph ? icon(glyph) : ''}<div class="pz-card-content">${label ? `<span class="pz-kicker">${esc(label)}</span>` : ''}<strong>${text(title,'card title')}</strong>${metric ? `<span class="pz-metric">${esc(metric)}</span>` : ''}${body ? `<p>${esc(body)}</p>` : ''}${refs ? `<div class="pz-card-links">${links(refs)}</div>` : ''}</div></div>`;
const stepFlow = (values, extra = '') => list(items(values, 'steps'), (v,i) => `${i ? `<span class="pz-connector" aria-hidden="true">${svg('arrow-right')}</span>` : ''}${card({...v, label: v.label ?? `Step ${i+1}`})}`, 'ol', `pz-steps ${extra}`);

const journeyStageId = (id,n) => `fig-${id}-stage-${n}`;
export const figureAnchors = meta => [
  `fig-${meta.id}`, `title-${meta.id}`,
  ...(meta.type === 'eraser' ? [`zoom-${meta.id}`] : []),
  ...(meta.type === 'journey' ? sourceOf(meta).groups.flatMap(g => g.stops.map(({n})=>journeyStageId(meta.id,n))) : []),
];
const screenHref = (id,{atlas,standalone}) => standalone ? `#screen-${id}` : `${atlas?'../':'diagrams/'}prototype-review/index.html#screen-${id}`;
function screenImage(id,alt) {
  assert(/^[a-z]+$/.test(id), `Invalid prototype screen: ${id}`);
  const jpg = fs.readFileSync(file(`prototype-review/screens/${id}.jpg`));
  assert(jpg[0]===255 && jpg[1]===216, `Not a JPEG: ${id}`);
  return `<img src="data:image/jpeg;base64,${jpg.toString('base64')}" alt="${text(alt,'prototype image alt')}" width="390" height="844">`;
}
function journey({groups},meta,context) {
  const screens = new Map(json('sources/prototype-screens.json').screens.map(s=>[s.id,s]));
  const assigned = new Set();
  const stages = items(groups,'journey groups').flatMap(({label,detail,stops})=>{
    const detailMeta = manifest.find(m=>m.id===detail && m.type==='journey-detail');
    assert(detailMeta, `Unknown journey detail: ${detail}`);
    const data = sourceOf(detailMeta);
    assert(stops.length === data.stages.length, `Journey and detail counts differ: ${detail}`);
    return stops.map(({n,screens:ids,note},i)=>{
      const stage = data.stages[i];
      assert(n===stage.n, `Journey and detail order differ: ${detail}`);
      const previews = ids.map(id=>{
        assert(screens.has(id) && !assigned.has(id), `Unknown or repeated journey screenshot: ${id}`);
        assigned.add(id);
        return screens.get(id);
      });
      return {...stage,label,detail,note,previews,role:data.role};
    });
  });
  assert(stages.length===11 && stages.every((s,i)=>s.n===i+1), 'Journey must contain all 11 ordered stages');
  assert(assigned.size===screens.size, `Missing journey screenshots: ${[...screens.keys()].filter(id=>!assigned.has(id)).join(', ')}`);
  const nav = (stage,direction) => {
    if (!stage) return '';
    return `<a class="pz-journey-step-link" data-direction="${direction}" href="#${journeyStageId(meta.id,stage.n)}" aria-label="${direction}: ${esc(stage.name)}">${svg('arrow-right')}</a>`;
  };
  const phaseLinks = groups.map(g=>link({label:g.label,target:journeyStageId(meta.id,g.stops[0].n)})).join('');
  return `<p class="pz-journey-hint">Swipe or scroll sideways, use the arrows on a card, or jump to a phase. Select a screenshot to see it at full size and read its tap path.</p><nav class="pz-journey-jumps" aria-label="Jump to a journey phase">${phaseLinks}</nav>` +
    `<div class="pz-journey-scroll" role="region" tabindex="0" aria-label="Horizontal journey map. Use left and right arrow keys to scroll.">` +
    list(stages,(s,i)=>{
      const previews = s.previews.length ? list(s.previews,({id,label})=>
        `<a class="pz-journey-screen" href="${screenHref(id,context)}" aria-label="${esc(label)}: open prototype screen details">${screenImage(id,`${label} screenshot`)}<span>${text(label,'prototype screen title')}</span></a>`, 'ul', `pz-journey-screens${s.previews.length<=2?' pz-journey-screens-few':''}`)
        : '<p class="pz-journey-missing">No prototype screen</p>';
      return `<div id="${journeyStageId(meta.id,s.n)}" class="pz-journey-card pz-${tone(s.role)}" tabindex="-1"><div class="pz-journey-head"><span class="pz-kicker">${text(s.label,'phase label')}</span><div class="pz-journey-stop"><span class="pz-ordinal">${s.n}</span>${icon(s.glyph)}<strong>${text(s.name,'stage name')}</strong></div><div class="pz-journey-controls">${nav(stages[i-1],'Previous')}${nav(stages[i+1],'Next')}</div></div><p class="pz-journey-goal">${text(s.goal,'stage goal')}</p>${previews}<p class="pz-journey-note">${text(s.note,'prototype boundary')}</p><p class="pz-card-links">${link({label:'Phase details',target:`fig-${s.detail}`})}</p></div>` +
        (i<stages.length-1 ? `<span class="pz-journey-arrow" aria-hidden="true">${svg('arrow-right')}</span>` : '');
    },'ol','pz-journey') + '</div>';
}

const renderers = {
  mockup: (source,meta) => renderFeedbackMockup(source,meta,{items,text,esc,tone}),
  strata: ({rows}) => list(items(rows,'tiers'), ({label, cards},i) =>
    `<div class="pz-tier-label"><span>${String(i+1).padStart(2,'0')}</span> ${text(label,'tier name')}</div>${list(items(cards,'tier nodes'),card,'ul','pz-grid')}`, 'ol','pz-tiers'),
  journey,
  'journey-detail': ({role, stages}) => list(items(stages,'journey detail stages'), s =>
    `<div class="pz-stage pz-${tone(role)}"><div class="pz-stage-head"><span class="pz-ordinal">${s.n}</span>${icon(s.glyph)}<strong>${text(s.name,'stage name')}</strong></div>` +
    `<dl>${[['Aim','goal'],['Action','action'],['Touchpoint','touchpoint'],['Possible friction','friction'],['ZIPPP response','response'],['Success evidence','success']].map(([label,k])=>`<div><dt>${label}</dt><dd>${text(s[k],k)}</dd></div>`).join('')}</dl>` +
    `${s.moment ? `<p class="pz-moment pz-pending">${icon('badge-check')}<span><strong>Moment of truth</strong> ${esc(s.moment)}</span></p>` : ''}<p class="pz-card-links">${links(items(s.refs,'stage references'))}</p></div>`, 'ol','pz-stages'),
  flow: ({steps,branches,branchesLabel}) => stepFlow(steps) + (branches ?
    `<div class="pz-branch-label">${text(branchesLabel,'branch heading')}</div>${list(items(branches,'branches'),card,'ul','pz-grid pz-branches')}` : ''),
  states: ({states, transitions}) => list(items(transitions,'transitions'), ({from,to,event,body}) => {
    const start = states[from], end = states[to];
    assert(start && end, `Unknown transition endpoint: ${from} → ${to}`);
    return `<div class="pz-transition"><span class="pz-state pz-${tone(start.role)}">${icon(start.glyph)}${text(start.title,'source state')}</span><div class="pz-event">${svg('arrow-right')}<div><strong>${text(event,'transition condition')}</strong>${body ? `<span>${esc(body)}</span>` : ''}</div></div><span class="pz-state pz-${tone(end.role)}">${icon(end.glyph)}${text(end.title,'target state')}</span></div>`;
  },'ul','pz-transitions'),
  story: ({steps, branches, branchesLabel}) => stepFlow(steps,'pz-story') + (branches ?
    `<div class="pz-branch-label">${text(branchesLabel,'story branch heading')}</div>${list(items(branches,'story branches'),card,'ul','pz-grid pz-branches')}` : ''),
  lanes: ({actors, steps}) => {
    assert(items(actors,'swimlane actors').length === 5, 'Expected five swimlane actors');
    const actorIndex = new Map(actors.map(({id},i) => [id,i]));
    assert(actorIndex.size === actors.length && actors.every(a => /^[a-z]+$/.test(a.id)), 'Invalid swimlane actor identifiers');
    const direction = (from,to) => to == null ? 'down' : to < from ? 'back' : to === from ? 'down' : to - from > 1 ? 'skip' : 'ahead';
    return `<div class="pz-lane-heads" aria-hidden="true">${actors.map(a=>`<div class="pz-${tone(a.role)}">${icon(a.glyph)}<strong>${text(a.name,'swimlane actor name')}</strong></div>`).join('')}</div>` + list(items(steps,'lane steps'), ({actor, action, send, to},i) => {
      const a = actors[actorIndex.get(actor)];
      assert(a, `Unknown swimlane actor: ${actor}`);
      assert(!to || actorIndex.has(to), `Unknown swimlane target: ${to}`);
      if (to) assert(steps[i+1]?.actor === to && send, `Swimlane handoff from ${actor} must label and reach next actor ${to}`);
      else assert(!send && (i === steps.length-1 || steps[i+1].actor === actor), `Unlabeled swimlane handoff at ${i+1}`);
      const from = actorIndex.get(actor), target = actorIndex.get(to);
      const d = direction(from,target);
      const connector = i === steps.length-1 ? '' : `<div class="pz-lane-line" aria-hidden="true" style="--lower:${Math.min(from,target ?? from)};--higher:${Math.max(from,target ?? from)};--target:${target ?? from}"></div>`;
      return `<div class="pz-lane-node pz-${a.role}" style="--pz-lane:${from+1}"><strong><span class="pz-ordinal">${i+1}</span>${esc(a.name)}</strong><p>${text(action,'lane action')}</p>${to ? `<div class="pz-handoff" data-direction="${d}">${svg('arrow-down')}<span><b>${esc(actors[target].name)}</b> ${esc(send)}</span></div>` : ''}</div>${connector}`;
    }, 'ol','pz-lanes');
  },
  tree: ({root,groups}) => `<div class="pz-tree-root">${card(root)}</div>` + list(items(groups,'subtrees'), ({role, glyph, title, nodes, refs}) =>
    `<div class="pz-tree-group pz-${tone(role)}"><strong>${icon(glyph)}${text(title,'tree group')}</strong>${list(items(nodes,'tree nodes'), ({name, detail})=>`<strong>${text(name,'tree node')}</strong>${detail ? ` <span>${esc(detail)}</span>` : ''}`,'ul','pz-leaves')}${refs ? `<p class="pz-card-links">${links(refs)}</p>`:''}</div>`, 'ul','pz-grid pz-tree'),
  money: ({steps}) => list(items(steps,'balance frames'),({title, role, delta, balances},i) => {
    assert(Array.isArray(balances) && balances.length===4 && balances.every(Number.isSafeInteger),'Expected four safe integer amounts');
    assert(balances[0]+balances[1]===balances[2],'Total funds do not reconcile');
    const format = n => `Rp${new Intl.NumberFormat('en-US').format(n)}`;
    return `<div class="pz-money-card pz-${tone(role)}"><div class="pz-money-lead"><span class="pz-ordinal">${i+1}</span><strong>${text(title,'example title')}</strong><p>${text(delta,'financial explanation')}</p></div><dl>${balances.map((v,j)=>{
      const diff = i ? v-steps[i-1].balances[j] : null;
      return `<div><dt>${['Cash','Savings','Total funds','Spending'][j]}</dt><dd><strong>${format(v)}</strong>${diff !== null ? `<span>${diff === 0 ? 'No change' : `${diff>0 ? '+' : '−'}${format(Math.abs(diff))}`}</span>` : ''}</dd></div>`;
    }).join('')}</dl></div>`;
  },'ol','pz-money'),
  prototype: ({screens},_meta,context) => list(items(screens,'prototype highlights'),({id,title,body,alt}) =>
    `<div class="pz-prototype-card">${screenImage(id,alt)}<div><strong><a href="${screenHref(id,context)}">${text(title,'prototype screen title')}</a></strong><p>${text(body,'prototype path')}</p></div></div>`, 'ul','pz-grid pz-prototype-screens'),
  eraser: (source,meta) => {
    const image = fs.readFileSync(file(meta.output));
    assert(image.subarray(0,8).equals(Buffer.from([137,80,78,71,13,10,26,10])), `Not PNG: ${meta.output}`);
    const w = image.readUInt32BE(16), h = image.readUInt32BE(20);
    return `<div class="pz-rasters"><input class="pz-zoom" type="checkbox" id="zoom-${meta.id}"><label for="zoom-${meta.id}">${icon('search')} Full-size diagram</label><div class="pz-raster-view" role="region" tabindex="0" aria-label="Diagram image: scroll when full-size is selected"><img width="${w/2}" height="${h/2}" src="data:image/png;base64,${image.toString('base64')}" alt="${esc(meta.alt)}"></div>${list(items(source.equivalent,'Eraser text equivalent'),card,'ul','pz-grid pz-image-key')}</div>`;
  },
};

export function validateManifest() {
  const ids = new Set();
  for (const meta of items(manifest,'manifest figures')) {
    assert(/^[a-z][a-z0-9]*(?:-[a-z0-9]+)*$/.test(meta.id) && !ids.has(meta.id), `Invalid/duplicate figure ID: ${meta.id}`);
    ids.add(meta.id);
    for (const k of ['title','alt','caption','section']) text(meta[k],`${meta.id}.${k}`);
    assert(Object.hasOwn(renderers,meta.type), `Unsupported figure type: ${meta.type}`);
    assert(meta.output === (meta.type === 'eraser' ? `rendered/${meta.id}.png` : `rendered/atlas.html#fig-${meta.id}`), `Invalid output path: ${meta.output}`);
    items(meta.requirements,'requirements');
    sourceOf(meta);
  }
  for (const [source, values] of sourceCache) for (const id of Object.keys(values))
    assert(manifest.some(m => m.id === id && m.source === source), `Orphan figure definition: ${id}`);
}

export function renderFigure(meta, { atlas = false, standalone = false } = {}) {
  try {
    const output = renderers[meta.type](sourceOf(meta),meta,{atlas,standalone});
    const reviewLinks = atlas ? '' : `<a class="pz-permalink" href="#fig-${meta.id}" aria-label="Permalink to ${esc(meta.title)}">#</a>`;
    return `<figure class="pz-figure" data-kind="${meta.type}" id="fig-${meta.id}" aria-labelledby="title-${meta.id}"><figcaption><div class="pz-figure-label"><span>Figure · ${esc(meta.family)}</span>${reviewLinks}</div><strong class="pz-title" id="title-${meta.id}">${esc(meta.title)}</strong><p>${esc(meta.caption)}</p>${meta.type!=='eraser' ? `<p class="visually-hidden">${esc(meta.alt)}</p>`:''}</figcaption><div class="pz-visual">${output}</div><div class="pz-source"><span>Source</span> ${atlas ? `${esc(meta.section)} · ${meta.requirements.map(ref=>esc(ref.label)).join(' · ')}` : links(meta.requirements)}</div></figure>`;
  } catch (error) { throw new Error(`Figure ${meta.id}: ${error.message}`, { cause: error }); }
}
export const css = () => themeCss + '\n' + fs.readFileSync(file('figures.css'),'utf8');
export const notices = () => `<!--\n${fs.readFileSync(file('NOTICES.md'),'utf8')}-->`;
export const renderDigest = () => {
  const hash = createHash('sha256');
  for (const f of ['theme.mjs','render.mjs','package-lock.json','../../apps/expo-compat/src/design/brand-v3.colors.json']) hash.update(fs.readFileSync(file(f)));
  for (const meta of manifest.filter(m=>m.type==='eraser')) hash.update(JSON.stringify([meta.output, sourceOf(meta).diagram]));
  return hash.digest('hex');
};
export function verifyPrototypeArtifacts() {
  const {screens} = json('sources/prototype-screens.json');
  const review = json('prototype-review/results.json');
  const hashFile = name => createHash('sha256').update(fs.readFileSync(file(name))).digest('hex');
  assert(review.prototypeHash === hashFile('../../apps/expo-compat/design/prototype.html') &&
    review.mapHash === hashFile('sources/prototype-screens.json'), 'Prototype map is stale. Run node spec/diagrams/prototype-review.mjs.');
  const gallery = fs.readFileSync(file('prototype-review/index.html'),'utf8');
  for (const {id} of screens) {
    assert(/^[a-z]+$/.test(id) && gallery.includes(`id="screen-${id}"`) && fs.existsSync(file(`prototype-review/screens/${id}.jpg`)), `Missing prototype review artifact: ${id}`);
  }
}

export function verifyRasterArtifacts() {
  const stamp = json('rendered/stamp.json');
  assert(stamp.inputs === renderDigest(), 'Rendered inputs changed. Run node scripts/build-prd.mjs --render-diagrams with supported Node/Chromium.');
  for (const name of [...manifest.filter(m=>m.type==='eraser').map(m=>m.output),'rendered/icons.json']) {
    assert(stamp.assets[name] === createHash('sha256').update(fs.readFileSync(file(name))).digest('hex'), `Stale or modified rendered asset: ${name}`);
  }
}

export function atlasHtml(baseCss) {
  const figures = manifest.map(meta=>renderFigure(meta,{atlas:true})).join('\n').replace(/href="#((?!fig-|zoom-|title-)[a-z0-9-]+)"/g,'href="../../PRD.html#$1"');
  return `<!doctype html>\n${notices()}\n<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>ZIPPP PRD figure atlas</title><style>${baseCss}\n${css()}</style></head><body><header><p>ZIPPP · Figure atlas</p></header><main><h1>PRD figure atlas</h1><p>Generated visual reference. Read requirements and context in the <a href="../../PRD.html">standalone PRD</a>.</p><nav aria-label="Figures"><ul>${manifest.map(m=>`<li><a href="#fig-${m.id}">${esc(m.title)}</a></li>`).join('')}</ul></nav>${figures}</main></body></html>\n`;
}
