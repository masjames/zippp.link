import fs from 'node:fs';
import rough from 'roughjs';
import { createHash } from 'node:crypto';

const g = rough.generator();
const opts = seed => ({ seed, roughness:.92, bowing:.9, strokeWidth:1.2, fixedDecimalPlaceDigits:2 });
const shapes = {
  frame: [[240,180],g.rectangle(3,3,234,174,opts(73))],
  card: [[180,90],g.rectangle(3,3,174,84,opts(56))],
  line: [[180,10],g.line(3,5,177,5,opts(85))],
  arrow: [[46,32],g.linearPath([[4,17],[40,15],[32,8],[40,15],[32,24]],opts(23))],
};
const paths = Object.fromEntries(Object.entries(shapes).map(([name,[view,drawable]])=>[name,{view:[0,0,...view],d:g.toPaths(drawable).map(p=>p.d)}]));
const inputs = createHash('sha256').update(fs.readFileSync(new URL(import.meta.url))).update(fs.readFileSync(new URL('package-lock.json',import.meta.url))).digest('hex');
fs.mkdirSync(new URL('rendered/',import.meta.url),{recursive:true});
fs.writeFileSync(new URL('rendered/sketch-markup.json',import.meta.url), JSON.stringify({inputs,paths},null,2)+'\n');
console.log(`Rough.js: generated ${Object.keys(paths).length} seeded, reusable sketch shapes.`);
