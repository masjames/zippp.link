import fs from 'node:fs';
import { createHash } from 'node:crypto';
import { renderSketch } from './sketches.mjs';
import { palette } from './theme.mjs';

const here = new URL('./',import.meta.url);
const read = name => fs.readFileSync(new URL(name,here));
const json = name => JSON.parse(read(name));
const sha = buf => createHash('sha256').update(buf).digest('hex');
const pinRoles = {
  'money-after':['confirmed','pending','action','ops'],
  'money-picker':['client','confirmed'], 'money-last-cycle':['client','confirmed','action'],
  'left-to-use':['client','pending','action'], 'bills-to-pay':['client','pending'],
  'wallets-after':['client','action'], 'activity-cash':['client','confirmed'], 'edittx-after':['client','pending'],
  'count-cash':['client','confirmed'], 'cash-difference':['confirmed','action','pending'], 'cash-after':['confirmed','ops','client'],
  'settings-reminders':['client','confirmed'], nudge:['client','ops'],
};
export const roleForPin = (screen,index) => pinRoles[screen]?.[index-1] ?? 'context';
export function pinCss(screen) {
  return (pinRoles[screen] ?? []).map((role,i)=>`.n[data-pin="${i+1}"]{background:${palette[role].ink}}`).join('');
}
export const mockupInputs = () => sha(Buffer.concat(['mockups.mjs','feedback-mockups.mjs','theme.mjs','../../apps/expo-compat/src/design/brand-v3.colors.json','package-lock.json'].map(read)));
const validId = id => /^[a-z][a-z0-9-]*$/.test(id);
export function verifyMockupArtifacts() {
  const stamp = json('mockups/stamp.json');
  if (stamp.inputs !== mockupInputs()) throw new Error('Feedback mockups are stale. Run node spec/diagrams/mockups.mjs.');
  const panels = Object.values(json('sources/feedback-mockups.json')).flatMap(group => group.panels);
  const expected = [...new Set(panels.map(p=>p.image).filter(id=>!id.startsWith('proto:')))].sort();
  if (JSON.stringify(expected) !== JSON.stringify(Object.keys(stamp.assets).sort())) throw new Error('Mockup assets do not match the figure definitions');
  for (const {image,notes} of panels) {
    if (!image.startsWith('proto:') && pinRoles[image]?.length !== notes.length) throw new Error(`Pin colors and annotations do not match: ${image}`);
  }
  for (const id of expected) {
    if (!validId(id) || stamp.assets[id] !== sha(read(`mockups/${id}.jpg`))) throw new Error(`Stale or invalid mockup: ${id}`);
  }
}

let sketches;
export function renderFeedbackMockup({panels,note},meta,helpers) {
  const { items, text } = helpers;
  const inline = value => text(value,'mockup annotation').replace(/\*\*([^*]+)\*\*/g,'<strong>$1</strong>');
  const markup = items(panels,'mockup panels').map(({tag,image,alt,notes})=>{
    const original = image.startsWith('proto:');
    const id = original ? image.slice('proto:'.length) : image;
    if (!validId(id)) throw new Error(`Invalid screen ID: ${id}`);
    const bytes = read(`${original ? 'prototype-review/screens' : 'mockups'}/${id}.jpg`);
    if (bytes[0]!==255 || bytes[1]!==216) throw new Error(`Not a JPEG: ${id}`);
    const scale = original ? 1 : 2;
    return `<li><strong class="fm-tag">${text(tag,'mockup stage')}</strong><img src="data:image/jpeg;base64,${bytes.toString('base64')}" width="${390*scale}" height="${844*scale}" alt="${text(alt,'mockup alt')}"><div class="fm-notes"><strong>${original?'What the prototype shows':'What the numbers mark'}</strong><ol>${items(notes,'screen notes').map((value,i)=>`<li class="pz-${roleForPin(id,i+1)}"><span class="fm-pin" aria-hidden="true">${i+1}</span><span>${inline(value)}</span></li>`).join('')}</ol></div></li>`;
  }).join('');
  sketches ??= json('sources/feedback-sketches.json');
  const first = sketches[meta.id];
  return `<ol class="fm-panels" data-count="${panels.length}">${markup}</ol><p class="fm-note">${text(note,'concept boundary')}</p>${first?`<details class="fm-wireframe"><summary>Show earlier wireframe</summary>${renderSketch(first,helpers)}</details>`:''}`;
}