import assert from 'node:assert/strict';
import fs from 'node:fs';
import { createHash } from 'node:crypto';
import { chromium } from 'playwright-core';
import { chromiumExecutable } from './render.mjs';
import { json } from './figures.mjs';
import { prototypeMap, prototypeMapCss } from './prototype-map.mjs';
import { brand } from './theme.mjs';

const prototype = new URL('../../apps/expo-compat/design/prototype.html', import.meta.url);
const output = new URL('./prototype-review/', import.meta.url);
const source = new URL('./sources/prototype-screens.json',import.meta.url);
const { groups, screens, next } = json('sources/prototype-screens.json');
const ids = new Set(screens.map(s => s.id));
assert.equal(ids.size, screens.length, 'Duplicate screen ID');
for (const [from,tos] of Object.entries(next)) assert(ids.has(from) && tos.every(id=>ids.has(id)), `Invalid next-screen link: ${from}`);
assert.equal(groups.length, new Set(groups.map(g=>g.id)).size, 'Duplicate group ID');
for (const s of screens) {
  assert(/^[a-z]+$/.test(s.id) && groups.some(g=>g.id===s.group) && s.actions.length && s.expo, `Invalid entry: ${s.id}`);
}

const browser = await chromium.launch({executablePath:chromiumExecutable(), args:['--disable-background-networking','--proxy-server=http://127.0.0.1:9']});
const screenshots = new Map();
const paths = new Map();
const checks = [];
const problems = [];
const external = [];
try {
  const context = await browser.newContext({offline:true,reducedMotion:'reduce',viewport:{width:960,height:920}});
  await context.route(/^https?:/,route=>{ external.push(route.request().url()); return route.abort(); });
  const page = await context.newPage();
  page.on('pageerror',e=>problems.push(e.message));
  await page.goto(prototype.href);
  const manifest = await page.evaluate(() => SCREENS.map(([id])=>id));
  assert.deepEqual([...ids].sort(), [...manifest].sort(), 'Map must cover each registered prototype screen');
  const current = () => page.evaluate(() => current);
  const screen = page.locator('#screen');
  async function tap(control) {
    if (typeof control === 'object' && control.wait) {
      await page.waitForFunction(expected=>current===expected,control.wait);
      return;
    }
    const selector = typeof control === 'string' ? screen.locator(`[data-pencil-name=${JSON.stringify(control)}]`) : screen.getByText(control.text,{exact:true});
    await selector.first().click({timeout:4000});
  }
  async function open(s) {
    // Reset the review entry point without using any workbench index button as a route.
    await page.evaluate(()=>{stack=[]; render('welcome');});
    const path = [await current()];
    for (const control of s.visit) {
      await tap(control);
      path.push(await current());
    }
    // The editable art exists but the generated management parent is missing.
    if (s.inspection === 'isolated-form') {
      assert.equal(await page.locator('template#t-wallets').count(),0);
      await page.evaluate(()=>openWallet(null));
    }
    assert.equal(await current(),s.id, `Unable to visit ${s.id}`);
    return path;
  }
  const byId = new Map(screens.map(s=>[s.id,s]));
  await page.mouse.move(0,0);
  // Capture setup before its timer expires, and capture the forms via their real open handlers.
  for (const s of screens) {
    paths.set(s.id,await open(s));
    await page.mouse.move(0,0);
    screenshots.set(s.id,await page.locator('#device').screenshot({type:'jpeg',quality:83,animations:'disabled',scale:'css',timeout:6000}));
  }
  async function follow(from,control,dest,toast) {
    await open(byId.get(from));
    await tap(control);
    assert.equal(await current(),dest,`${from} → ${dest}`);
    if (toast) assert.match(await page.locator('#toast').textContent(),toast);
    checks.push(`${from}: ${typeof control==='string'?control:control.text} → ${dest}`);
  }
  await follow('home','Tab Activity','activity');
  await follow('home','Block Internet','bill');
  await follow('home','Tab Money','money');
  await follow('capture','Button','capture',/waits in the queue/);
  await follow('capture',{text:'Choose photo'},'capture',/not wired/);
  await follow('capture',{text:'Type it manually'},'what');
  await follow('capture',{text:'3 receipts to review'},'receipts');
  await follow('review','Approve button','receipts',/Written to your Sheet/);
  await follow('review','Discard','receipts',/Nothing was written/);
  await follow('cashflow','Action','editbill');
  await follow('bill','Action','bill',/Marked paid/);
  await follow('savings','Left','addsave');
  await follow('space','Invite someone button','space',/invite link/);
  await follow('settings','Row Sign out','welcome');
  await follow('privacy','Row Disconnect Sheet','privacy',/keeps your Sheet/);
  await open(byId.get('settings'));
  for (const layer of ['Row Wallets','Row Receipts']) assert.equal(await screen.locator(`[data-pencil-name=${JSON.stringify(layer)}]`).count(),0);
  await follow('accounts','Add account button','accounts');
  await open(byId.get('payday'));
  await tap('Payday Last'); await tap('Save payday button');
  assert.equal(await current(),'settings');
  assert.match(await screen.locator('[data-pencil-name="Row Payday"]').innerText(),/Last day/i);
  checks.push('payday: last day applied to sample setting');
  assert(external.every(url=>url==='https://fonts.googleapis.com/css2?family=Inter:wght@100..900&family=Nunito:wght@200..1000&display=swap'), 'Unexpected non-font request');
  assert.deepEqual(problems,[],'Prototype browser errors');
} finally { await browser.close(); }

const asset = new URL('screens/',output);
fs.mkdirSync(asset,{recursive:true});
for (const [id,buffer] of screenshots) fs.writeFileSync(new URL(`${id}.jpg`,asset),buffer);
const review = {prototypeHash:createHash('sha256').update(fs.readFileSync(prototype)).digest('hex'),mapHash:createHash('sha256').update(fs.readFileSync(source)).digest('hex'),screens:screens.map(s=>({id:s.id,entrance:paths.get(s.id),...(s.inspection?{inspection:s.inspection}:{})})),checks,blockedExternal:external,problems};
const paper=brand.families.paper;
fs.writeFileSync(new URL('index.html',output),`<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>ZIPPP · 30-screen prototype map</title><style>
:root{--paper:${paper[50]};--surface:${paper[100]};--line:${paper[200]};--focus:${brand.families.mineral[700]}}
*{box-sizing:border-box}body{font:1rem/1.6 system-ui,sans-serif;color:${brand.families.forest[900]};background:var(--paper);margin:0}main{width:min(1140px,calc(100% - 2rem));margin:2rem auto}h1,h2,h3,h4{line-height:1.2}h1{max-width:24ch}a{color:${brand.families.terracotta[800]};text-underline-offset:.15em}:focus-visible{outline:3px solid var(--focus);outline-offset:3px}
${prototypeMapCss}</style><main><h1>ZIPPP prototype: every screen and where it goes</h1><p>See the <a href="../../PRD.html#prototype-relationship-and-limits">PRD</a> for the intended contracts.</p>${prototypeMap({review})}</main></html>\n`);
fs.writeFileSync(new URL('results.json',output),JSON.stringify(review,null,2)+'\n');
console.log(`Prototype map: ${screens.length} captured screens, ${screens.filter(s=>s.inspection).length} isolated form, ${checks.length} additional tap checks, external font stylesheet blocked; no data calls or browser errors.`);
