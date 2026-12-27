// Visual cues for the English PRD prose and tables; authored wording stays in PRD.md.
const kinds = {
  'Guide': 'client',
  'Data rule': 'confirmed',
  'Requirement': 'action',
  'Boundary': 'ops',
  'Evidence': 'pending',
  'Open decision': 'pending',
  'Stop-ship': 'blocked',
};

export function callout(label) {
  const lead = label.match(/^\*\*([^*:]+):\*\*(?:\s|$)/)?.[1];
  return Object.hasOwn(kinds,lead) ? {role:kinds[lead],lead} : null;
}

const status = new Map([
  ['Complete','confirmed'], ['Open.','pending'], ['Open by channel.','pending'],
  ['0; hard requirement','blocked'],
  ['Required in this production release:','action'],
  ['Implementation status:','pending'], ['Connected-release boundary.','ops'],
  ['Illustrative receipt task:','client'], ['Ownership boundary:','confirmed'],
  ['Honesty note:','pending'], ['Prototype boundary:','ops'], ['Unfinished suggestion:','pending'],
]);
export const emphasisRole = label => status.get(label);

// Opt in by bolding these exact terms in PRD.md. Do not paint every recurrence.
export const conceptRoles = Object.freeze({
  client: ['personal financial wellbeing platform','google consent','home','date and time','by wallet','activity','wallet balance','period picker','wallet history','visible keyboard focus','screen-reader announcements','prototype screen map'],
  confirmed: ['personal google sheet','personal google drive','user-owned','accepted personal transactions','matches the sheet after reload','sheet rows and drive photos remain','confirmed result','one expense','canonical','confirmed snapshot','savings','files remain','snapshot'],
  action: ['explicit approval','one approval per receipt','same operation key','whole-rupiah safe integer','preview','rechecks','undo','transfer','mark paid','operation key','raw values','save one neutral adjustment','atomic','idempotent'],
  ops: ['server-authoritative','web-only','same feature set','expo app','primary design reference','next.js api','paddleocr','deepseek vision','gemini','operational storage','space records','brand v3','existing web credit rules','entitlements','authenticated next.js path','source of truth'],
  pending: ['pending receipt','what’s left after bills','start tracking again','manual fallback','unknown values','flags','forecast only','illustrative','hypothesis','approved preview','local candidate only','physical-device gate','owner approval','open accounting decision','optional nudges','unfinished suggestion','stale'],
  blocked: ['no permissions before valid identity','no sample balances','no duplicate','fail closed','no native checkout','no raw receipt content','no public rollout','production mobile remains off','not approved scope','no cross-user exposure'],
});
const concepts = new Map(Object.entries(conceptRoles).flatMap(([role, terms]) => terms.map(term => [term,role])));
export const conceptRole = label => concepts.get(label.replace(/<\/?code>/g,'').toLowerCase());

export function priorityRole(value) {
  const priority = value.match(/^P[012](?:\s*\/\s*S[1-6])?$/)?.[0];
  return priority ? {P0:'action',P1:'pending',P2:'context'}[priority.slice(0,2)] : null;
}

export const presentationCss = `
.prd-key{padding:.72rem .9rem;margin:1.1rem 0 1.45rem;border:1px solid var(--line);border-radius:10px;background:var(--paper);font-size:.88rem}
.prd-key p{margin:.1rem 0 .5rem}
.prd-key ul{display:flex;flex-wrap:wrap;gap:.4rem;list-style:none;margin:0;padding:0}
.prd-key li{margin:0;padding:0}
.prd-label{display:inline-block;max-width:100%;border:1px solid var(--pz-color);border-radius:5px;padding:.06em .4em;background:var(--pz-wash);color:var(--pz-color);font-weight:750;line-height:1.3;white-space:normal;overflow-wrap:anywhere;box-decoration-break:clone}
.prd-callout{border-left-color:var(--pz-color);background:var(--pz-wash);margin:.8rem 0 1.1rem;padding:.7rem .95rem;line-height:1.48}
.prd-callout .prd-label{font-size:.82em;margin-inline-end:.3rem;vertical-align:.06em}
.prd-callout p>strong:not(.prd-label,.prd-concept){font-weight:770;color:var(--pz-color)}
.prd-concept{font-weight:800;color:var(--pz-color);background:linear-gradient(transparent 16%,var(--pz-wash) 16%);border-radius:3px;border-block-end:1px solid var(--pz-color);padding-inline:.13em;box-decoration-break:clone;-webkit-box-decoration-break:clone}
.prd-concept>code{color:inherit;background:transparent;font-weight:inherit;padding:0}
.prd-emphasis{background:var(--pz-wash);color:var(--pz-color);border-radius:4px;padding:.02em .2em;font-weight:750;box-decoration-break:clone;-webkit-box-decoration-break:clone}
.prd-row-title{font-weight:700;background:transparent;overflow-wrap:anywhere;text-align:left}
.prd-row-title>code{font-weight:680}
.prd-priority{white-space:normal;font-size:.84rem}
@media(forced-colors:active){.prd-callout,.prd-label,.prd-emphasis{border:1px solid CanvasText}.prd-concept{border-color:CanvasText}}
@media print{.prd-key,.prd-label,.prd-callout,.prd-emphasis,.prd-concept{print-color-adjust:exact;-webkit-print-color-adjust:exact}.prd-callout{break-inside:avoid}}
`;

export function colorKey() {
  const phrases = [
    ['Guide','How to read or use it'], ['Data rule','Ownership or preservation'],
    ['Requirement','Required behavior'], ['Boundary','Separate systems or limits'],
    ['Evidence','Proof or open decision'], ['Stop-ship','Release must stop'],
  ];
  return `<aside class="prd-key" aria-label="Highlight key"><p><strong>Highlight key</strong> · Color marks key concepts in the text. Bold words and callout labels carry the meaning without color.</p><ul>${phrases.map(([kind,phrase])=>`<li><span class="prd-label pz-${kinds[kind]}">${phrase}</span></li>`).join('')}</ul></aside>`;
}
