import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { chromium } from 'playwright-core';
import { chromiumExecutable } from './render.mjs';
import { esc, json, manifest } from './figures.mjs';
import { brand, palette } from './theme.mjs';

const widths = [1440, 768, 390];
const prototypeScreens = json('sources/prototype-screens.json').screens;
const out = process.argv[2] ? path.resolve(process.argv[2]) : fs.mkdtempSync(path.join(os.tmpdir(),'zippp-prd-review-'));
fs.mkdirSync(out,{recursive:true});
assert.equal(fs.readdirSync(out).length,0,'Use an empty review output directory');
const browser = await chromium.launch({executablePath:chromiumExecutable(),args:['--disable-gpu','--disable-background-networking','--proxy-server=http://127.0.0.1:9']});
const context = await browser.newContext({offline:true});
let external = [];
await context.route(/^https?:/, r => { external.push(r.request().url()); return r.abort(); });
const page = await context.newPage();
const tiles = await context.newPage();
const problems = [];
page.on('pageerror', e=>problems.push(e.message));
page.on('console', m=>{if (m.type()==='error' || m.type()==='warning') problems.push(m.text());});
const onlyHtml = path.join(out,'standalone','PRD.html');
fs.mkdirSync(path.dirname(onlyHtml));
fs.copyFileSync(new URL('../PRD.html',import.meta.url),onlyHtml);
const prd = pathToFileURL(onlyHtml).href;
const unexpectedFiles = [];
let standalone = true;
context.on('request', request=>{
  if (standalone && request.url().startsWith('file:') && request.url().split('#')[0]!==prd) unexpectedFiles.push(request.url());
});
const atl = new URL('rendered/atlas.html', import.meta.url).href;
const screenshots = [];
const report = [];
const checks = [];

function contrast(a,b) {
  const lum = c => c.slice(1).match(/../g).map(x=>parseInt(x,16)/255).map(v=>v<=.04045 ? v/12.92 : ((v+.055)/1.055)**2.4).reduce((s,v,i)=>s+v*[.2126,.7152,.0722][i],0);
  const [hi,lo] = [lum(a),lum(b)].sort((x,y)=>y-x);
  return (hi+.05)/(lo+.05);
}

function screenshotFile(name) { return path.join(out,name); }
function capture(page, name) { return page.screenshot({path:screenshotFile(name),animations:'disabled',scale:'css'}); }
async function captureFigures(width) {
  // Rehost the actual generated figure DOM and stylesheet at the same main width.
  // Isolating paint avoids recapturing the entire long PRD for every screenshot.
  const {style,figures}=await page.evaluate(() => ({style:document.querySelector('style').textContent,
    figures:[...document.querySelectorAll('.pz-figure')].map(f=>[f.id,{html:f.outerHTML,width:f.offsetWidth,height:f.offsetHeight}])}));
  const byId=new Map(figures);
  await tiles.setViewportSize({width,height:900});
  await tiles.setContent(`<!doctype html><html lang="en"><meta charset="utf-8"><style>${style}</style><main></main></html>`);
  for (const meta of manifest) {
    const file = `${width}-${meta.id}.png`;
    const original=byId.get(`fig-${meta.id}`);
    const measured=await tiles.locator('main').evaluate((main, html)=>{
      main.innerHTML=html;
      const f=main.firstElementChild;
      return [f.offsetWidth,f.offsetHeight];
    },original.html);
    assert.deepEqual(measured,[original.width,original.height],`Capture changed layout: ${meta.id}`);
    await tiles.locator('figure').screenshot({path:screenshotFile(file),animations:'disabled',scale:'css'});
    screenshots.push({file,width,...meta});
  }
}

try {
  for (const [role,{ink,wash}] of Object.entries(palette)) {
    assert(contrast(ink,wash)>=4.5, `Insufficient role contrast: ${role}`);
    assert(contrast(ink,brand.families.paper[50])>=4.5, `Insufficient badge contrast: ${role}`);
  }
  checks.push('All seven palette role pairs and paper/role badge pairs meet 4.5:1');
  for (const width of widths) {
    await page.setViewportSize({width,height:900});
    await page.goto(prd);
    const counts = await page.evaluate(() => {
      const figures = [...document.querySelectorAll('.pz-figure')];
      const anchors = [...document.querySelectorAll('[id]')].map(e=>e.id);
      const overflow = [];
      for (const f of figures) {
        for (const n of f.querySelectorAll('.pz-visual, .pz-grid, .pz-card, .pz-stage, .pz-journey-card, .pz-lane-node, .pz-tree-group, .pz-money-card, .pz-transition, .pz-state, .sk-frame, .sk-row, .sk-block, dd, .pz-raster-view')) {
          if (n.clientWidth && n.scrollWidth > n.clientWidth + 1) overflow.push(`${f.id} ${n.className || n.tagName} ${n.scrollWidth}/${n.clientWidth}`);
        }
      }
      return { ids:anchors.length, unique:new Set(anchors).size, figures:figures.length, tables:document.querySelectorAll('table').length,
        width:document.documentElement.scrollWidth, overflow, broken:[...document.querySelectorAll('a[href^="#"]')].filter(a=>!document.getElementById(decodeURIComponent(a.hash.slice(1)))).map(a=>a.hash),
        badImages:[...document.querySelectorAll('.pz-figure img')].filter(i=>!i.complete || !i.naturalWidth || !i.alt).map(i=>i.closest('figure')?.id),
        separateLinks:[...document.links].filter(a=>!a.getAttribute('href').startsWith('#')).map(a=>a.getAttribute('href')),
        badLabels:figures.filter(f=> !f.querySelector('figcaption') || !document.getElementById(f.getAttribute('aria-labelledby')) || !f.querySelector('.pz-source a')).map(f=>f.id),
        resources:performance.getEntriesByType('resource').filter(r=>!r.name.startsWith('data:')).map(r=>r.name),
      };
    });
    assert.equal(counts.figures,manifest.length);
    assert.equal(counts.tables,65,'Reference tables changed');
    const cues = await page.evaluate(() => {
      const sections=[...document.querySelectorAll('main>h2')].filter(h=>/^\d+\. /.test(h.textContent));
      const requirements=[...document.querySelectorAll('main>h3')].filter(h=>/^F[1-9]\. /.test(h.textContent));
      const highlights=[...document.querySelectorAll('strong.prd-concept')];
      const unmarked=sections.filter(h=>{
        for(let section=h.nextElementSibling;section && section.tagName!=='H2';section=section.nextElementSibling) {
          if(section.querySelector('.prd-concept')) return false;
        }
        return true;
      }).map(h=>h.id);
      return {
        sections:sections.length,
        requirements:requirements.length,
        missing:[...sections,...requirements].filter(h=>!h.nextElementSibling?.matches('.prd-callout') || h.nextElementSibling.querySelectorAll('strong').length<2).map(h=>h.id),
        colors:new Set([...document.querySelectorAll('.prd-callout')].map(e=>getComputedStyle(e).backgroundColor)).size,
        priorities:document.querySelectorAll('.prd-priority').length,
        gates:document.querySelectorAll('.prd-emphasis:is(.pz-pending,.pz-confirmed)').length,
        key:document.querySelectorAll('.prd-key li').length,
        inline: highlights.length,
        conceptColors: new Set(highlights.map(e=>getComputedStyle(e).color)).size,
        unmarked,
      };
    });
    assert.equal(cues.sections,15);
    assert.equal(cues.requirements,9);
    assert.deepEqual(cues.missing,[],'Each main section and F1–F9 needs a bold, labeled lead');
    assert.equal(cues.colors,6);
    assert.equal(cues.priorities,69);
    assert(cues.gates>=4);
    assert.equal(cues.key,6);
    assert(cues.inline>=40);
    assert.equal(cues.conceptColors,6);
    assert.deepEqual(cues.unmarked,[],'Each section must have highlights in the text itself');
    const mockups = page.locator('figure[data-kind="mockup"]');
    assert.equal(await mockups.count(),6);
    assert.equal(await mockups.locator('.fm-panels img').count(),16);
    assert.equal(await mockups.locator('.fm-wireframe').count(),6);
    const callouts = await mockups.locator('.fm-notes li').evaluateAll(rows=>rows.map(row=>({bold:row.querySelector('strong')?.textContent.trim(),color:getComputedStyle(row.querySelector('.fm-pin')).backgroundColor})));
    assert(callouts.every(c=>c.bold),'Each callout needs a bold text cue');
    assert(new Set(callouts.map(c=>c.color)).size>=5,'Mockup callouts should use the named highlight colors');
    assert.equal(await mockups.locator('button, input, select, svg:not([aria-hidden="true"])').count(),0,'Concept controls should be inert and artwork decorative');
    assert.equal(counts.ids,counts.unique);
    for (const key of ['overflow','broken','badImages','badLabels','resources','separateLinks']) assert.deepEqual(counts[key],[],`${width}px ${key}`);
    assert(counts.width <= width,`${width}px page horizontal overflow`);
    const map = page.locator('#fig-journey');
    const mapLayout = await map.evaluate(figure=>{
      const region=figure.querySelector('.pz-journey-scroll');
      const cards=[...region.querySelectorAll('.pz-journey-card')];
      const rects=cards.map(e=>e.getBoundingClientRect());
      return {
        scrolls:region.scrollWidth>region.clientWidth,
        horizontal:rects.every((r,i)=>r.top===rects[0].top && (!i || r.left>=rects[i-1].right)),
        arrows:region.querySelectorAll('.pz-journey-arrow').length,
        stops:cards.map(e=>e.querySelector('.pz-ordinal').textContent),
        screens:[...region.querySelectorAll('.pz-journey-screen')].map(a=>a.hash.slice(8)).sort(),
        missing:cards.filter(e=>e.querySelector('.pz-journey-missing')).map(e=>e.querySelector('.pz-ordinal').textContent),
      };
    });
    assert.deepEqual(mapLayout,{
      scrolls:true,horizontal:true,arrows:10,stops:Array.from({length:11},(_,i)=>String(i+1)),
      screens:prototypeScreens.map(s=>s.id).sort(),missing:['1','10'],
    });
    await capture(page, `prd-${width}.png`);
    await page.locator('#fig-receipt-story').scrollIntoViewIfNeeded();
    await capture(page,`prd-${width}-receipt-in-context.png`);
    await captureFigures(width);
    report.push({width,...counts});
    console.log(`Checked ${width}px (${counts.figures} figures, ${counts.tables} tables, no overflow)`);
  }
  await page.goto(`${prd}#6-product-requirements`);
  await capture(page,'390-requirement-highlights.png');
  await page.goto(`${prd}#receipt-extraction-reuse`);
  await capture(page,'390-inline-highlights.png');
  await page.goto(`${prd}#13-evidence-release-gates-and-risks`);
  await capture(page,'390-release-highlights.png');
  checks.push('Across all three widths: 15 section leads, 9 requirement leads, six color roles, 69 priority labels, four emphasized release statuses, and inline phrase highlights in every main section');
  await page.goto(prd);
  await page.keyboard.press('Tab');
  assert.equal(await page.locator(':focus').getAttribute('class'),'skip');
  await page.keyboard.press('Enter');
  assert.equal(new URL(page.url()).hash,'#main');
  for (const meta of manifest.filter(m=>m.type==='eraser')) {
    const figure=page.locator(`#fig-${meta.id}`);
    const region=figure.getByRole('region');
    assert.equal(await region.isVisible(),false);
    const zoom=figure.getByRole('checkbox',{name:'Full-size diagram'});
    await zoom.focus();
    await page.keyboard.press('Space');
    assert.equal(await region.isVisible(),true);
    await page.keyboard.press('Tab');
    assert.equal(await region.evaluate(el=>el===document.activeElement),true);
    const geometry=await region.evaluate(el=>[el.scrollWidth,el.clientWidth]);
    assert(geometry[0]>geometry[1]);
    await page.keyboard.press('ArrowRight');
    await page.waitForFunction(el=>el.scrollLeft>0, await region.elementHandle());
    await capture(page, `390-zoom-${meta.id}.png`);
    await zoom.focus();
    await page.keyboard.press('Space');
    assert.equal(await region.isVisible(),false);
  }
  checks.push('Skip link and all four full-size toggles and scroll regions work by keyboard at 390px');
  const journey = page.locator('#fig-journey');
  const journeyScroll = journey.getByRole('region');
  await journeyScroll.focus();
  await page.keyboard.press('ArrowRight');
  await page.waitForFunction(el=>el.scrollLeft>0,await journeyScroll.elementHandle());
  await journey.getByRole('link',{name:'Plan and share',exact:true}).click();
  await page.waitForURL(`${prd}#fig-journey-stage-7`);
  const plan = journey.locator('#fig-journey-stage-7');
  await page.waitForFunction(el=>{
    const card=el.getBoundingClientRect(),track=el.closest('.pz-journey-scroll').getBoundingClientRect();
    return card.left>=track.left && card.right<=track.right;
  },await plan.elementHandle());
  await capture(page,'390-journey-plan-stop.png');
  const next = plan.getByRole('link',{name:'Next: Correct'});
  await next.focus();
  await page.keyboard.press('Enter');
  await page.waitForURL(`${prd}#fig-journey-stage-8`);
  await journey.getByRole('link',{name:'Previous: Plan',exact:true}).click();
  await page.waitForURL(`${prd}#fig-journey-stage-7`);
  await plan.getByRole('link',{name:'Cash flow: open prototype screen details',exact:true}).click();
  await page.waitForURL(`${prd}#screen-cashflow`);
  assert(await page.locator('#screen-cashflow').isVisible());
  checks.push('All 11 journey stops form one scrollable track at 1440/768/390px, with ten arrows and all 30 prototype captures. Keyboard scroll, previous/next, phase jumps and a screenshot-to-screen link work offline at 390px.');
  const wireframe=page.locator('#fig-money-cards-sketch .fm-wireframe');
  assert.equal(await wireframe.locator('.sk-panels').isVisible(),false);
  await wireframe.locator('summary').focus();
  await page.keyboard.press('Space');
  assert.equal(await wireframe.locator('.sk-panels').isVisible(),true);
  await page.keyboard.press('Space');
  assert.equal(await wireframe.locator('.sk-panels').isVisible(),false);
  checks.push('Six mockup figures show 13 refined screens and 3 baselines with readable callouts; original wireframe opens with the keyboard');
  await page.locator('#fig-prototype-home').getByRole('link',{name:'Today / Home'}).click();
  await page.waitForURL(`${prd}#screen-home`);
  assert(await page.locator('.prd-prototype-map').evaluate(e=>e.open));
  const expected = prototypeScreens.length;
  assert.equal(await page.locator('.prototype-map article').count(),expected);
  assert.equal(await page.evaluate(async () => {
    await Promise.all([...document.images].map(image=>{image.loading='eager';return image.decode();}));
    return document.documentElement.scrollWidth;
  }),390);
  assert.deepEqual(await page.locator('a[href^="#"]').evaluateAll(links=>links.filter(a=>!document.getElementById(a.hash.slice(1))).map(a=>a.hash)),[]);
  await page.locator('#screen-home').getByRole('link',{name:'Cash flow',exact:true}).click();
  assert.equal(new URL(page.url()).hash,'#screen-cashflow');
  await capture(page,'390-prototype-map.png');
  checks.push(`Embedded prototype map: ${expected} images decoded in the isolated copy, linked Home to Cash flow at 390px`);
  await page.getByRole('link',{name:'Open the interactive prototype',exact:true}).first().click();
  await page.waitForURL(`${prd}#ref-interactive-prototype`);
  const proto=page.frameLocator('iframe[title="Interactive ZIPPP prototype"]');
  const prototypeLayer=name=>proto.locator(`#screen [data-pencil-name=${JSON.stringify(name)}]`).first();
  await prototypeLayer('Type bar').click({timeout:7000});
  await prototypeLayer('Open sheet').click();
  await prototypeLayer('Left to spend').click();
  assert(await prototypeLayer('Bill Electricity').isVisible());
  await capture(page,'390-embedded-prototype.png');
  checks.push('Interactive embedded v1 prototype: Welcome → workbook picker → Home → Cash flow without companion files');
  await page.getByRole('link',{name:'interactive v1.1 prototype',exact:true}).first().click();
  await page.waitForURL(`${prd}#ref-interactive-prototype-v11`);
  const protoV11=page.frameLocator('iframe[title="Interactive ZIPPP prototype v1.1"]');
  await protoV11.locator('#screen [data-pencil-name="Tab Money"]').first().click({timeout:7000});
  await protoV11.locator('#screen [data-v11="forecast"]').first().click();
  assert(await protoV11.locator('#screen [data-pencil-name="Electricity row"]').isVisible());
  checks.push('Interactive embedded v1.1 prototype: Today → Money → forecast bills in the standalone copy');
  await page.getByRole('link',{name:'Indonesian HTML',exact:true}).click();
  await page.waitForURL(`${prd}#ref-indonesian-prd`);
  await page.frameLocator('iframe[title="PRD Bahasa Indonesia"]').locator('#isi').waitFor({state:'attached'});
  await page.getByRole('link',{name:'Indonesian PRD source',exact:true}).click();
  assert(await page.locator(`${new URL(page.url()).hash} pre`).isVisible());
  await page.getByRole('link',{name:'pipeline',exact:true}).click();
  assert.match(await page.locator(`${new URL(page.url()).hash} pre`).innerText(),/runExtraction/);
  await page.getByRole('link',{name:'figure atlas',exact:true}).click();
  assert.equal(new URL(page.url()).hash,'#figure-index');
  checks.push('Indonesian HTML, Markdown, OCR source and figure index are reachable inside the isolated file');
  await page.goto(prd);
  await page.setViewportSize({width:768,height:900});
  await page.emulateMedia({media:'print'});
  assert.equal(await page.locator('.pz-zoom+label:visible').count(),0);
  assert.equal(await page.locator('.pz-raster-view:visible img').count(),4);
  assert.equal(await page.locator('.pz-permalink:visible').count(),0);
  assert.equal(await page.locator('.pz-journey-card:visible').count(),11);
  assert.equal(await page.locator('.pz-journey-screen img:visible').count(),0);
  assert(await page.locator('.pz-journey-scroll').evaluate(el=>el.scrollWidth===el.clientWidth));
  await page.locator('#fig-workbook').screenshot({path:screenshotFile('print-workbook.png'),scale:'css'});
  await page.pdf({path:screenshotFile('prd-print.pdf'),format:'A4',printBackground:true,margin:{top:'12mm',right:'12mm',bottom:'12mm',left:'12mm'}});
  checks.push('Print PDF generated; Eraser images visible, zoom and permalink controls hidden');
  assert.deepEqual(unexpectedFiles,[],'Companion file requests from the single HTML');
  standalone = false;
  await page.goto(atl);
  assert.equal(await page.locator('.pz-figure').count(),manifest.length);
  assert.deepEqual(await page.locator('.pz-figure img').evaluateAll(images=>images.filter(i=>!i.complete || !i.naturalWidth).map(i=>i.alt)),[]);
  assert.deepEqual(external,[],'HTTP requests during offline review');
  assert.deepEqual(problems,[],'Browser errors or warnings');
  checks.push('Isolated PRD and repository atlas load offline with zero HTTP requests, missing resources or browser warnings');

  const html = `<!doctype html><html lang="en"><meta charset="utf-8"><title>ZIPPP screenshot review</title><style>body{background:#fffbf7;color:#1f3529;font:16px system-ui;margin:1rem}.grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(18rem,1fr));gap:1rem}.grid a{display:block;color:inherit;background:white;border:1px solid #e8dfd5;padding:.6rem}.grid img{display:block;margin:.5rem auto;max-width:100%;height:320px;object-fit:contain;object-position:top}.grid b{display:block}</style><h1>ZIPPP screenshot review</h1><p>Offline Chromium captures from the actual PRD. Open any screenshot at full size.</p>${widths.map(w=>`<section data-width="${w}"><h2>${w}px</h2><div class="grid">${screenshots.filter(s=>s.width===w).map(s=>`<a href="${s.file}"><b>${esc(s.title)}</b><img src="${s.file}" alt=""></a>`).join('')}</div></section>`).join('')}</html>`;
  fs.writeFileSync(screenshotFile('gallery.html'),html);
  await page.emulateMedia({media:'screen'});
  await page.setViewportSize({width:1280,height:900});
  await page.goto(pathToFileURL(screenshotFile('gallery.html')).href);
  for (const width of widths) await page.locator(`section[data-width="${width}"]`).screenshot({path:screenshotFile(`contact-${width}.png`),scale:'css'});
  fs.writeFileSync(screenshotFile('results.json'),JSON.stringify({chromium:browser.version(),node:process.version,checks,report},null,2)+'\n');
  console.log(`Reviewed offline rendering at ${widths.join(', ')}px: ${screenshots.length} screenshots, 3 contact sheets, keyboard zoom, and print. ${out}`);
} finally { await browser.close(); }
