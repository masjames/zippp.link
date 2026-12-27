// Refined feedback mockups in the visual language of apps/expo-compat/design/prototype.html.
// Discussion material only: not product copy, not a spec, not app code.
// Render: node spec/diagrams/mockups.mjs   (needs playwright-core + local Chrome)
import fs from 'node:fs';
import { createHash } from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { mockupInputs, pinCss, roleForPin } from './feedback-mockups.mjs';
import { themeCss } from './theme.mjs';

const thisCycle = '25 Nov to 24 Dec';
const lastCycle = '25 Oct to 24 Nov';

const here = new URL('./', import.meta.url);
const local = name => new URL(name, here);
const outDir = local('mockups/');

const icon = (name, size = 20, sw = 1.8) => fs.readFileSync(local(`node_modules/lucide-static/icons/${name}.svg`), 'utf8')
  .replace(/^<!--[^>]*-->\s*/, '').replace(/\s*\n\s*/g, ' ')
  .replace(/width="24"/, `width="${size}"`).replace(/height="24"/, `height="${size}"`).replace(/stroke-width="2"/, `stroke-width="${sw}"`);

// Brand v3 values used by the prototype.
const C = { paper:'#FFFBF7', ink:'#1F3529', muted:'#62665B', line:'#E9EDE2', soft:'#F0ECE5', sage:'#DCE3D2', sageWash:'#E9EDE2',
  peach:'#FAE9DF', amberWash:'#FFFAE9', amberLine:'#FBE4A0', amberInk:'#92600E', forestWash:'#F1F8F2', forestLine:'#C0DBC9', forestInk:'#2F5E43',
  terracotta:'#A64E2E', mineralWash:'#E0EEF5', mineralInk:'#285B74', capture:'#1C3427', crimsonInk:'#962C2A' };

const css = `
*{box-sizing:border-box}html,body{margin:0;background:${C.paper}}
body{width:390px;height:844px;overflow:hidden;color:${C.ink};font-family:Nunito,system-ui,-apple-system,sans-serif;position:relative}
.sb{height:52px;display:flex;justify-content:space-between;align-items:center;padding:0 20px;font-size:13px;font-weight:600}
.sb i{display:flex;gap:5px;font-style:normal;align-items:center}
.hd{display:flex;justify-content:space-between;align-items:center;padding:14px 24px 10px;min-height:44px}
.hd .k{display:flex;align-items:center;gap:10px;font-size:11px;font-weight:700;letter-spacing:1px;color:${C.muted};text-transform:uppercase}
.hd .k svg{color:${C.ink}}.hd .r{font-size:13px;color:${C.muted}}
.chip{display:inline-flex;align-items:center;gap:4px;background:${C.soft};border-radius:99px;padding:7px 12px;font-size:13px;font-weight:600;color:${C.ink}}
.chip.on{background:${C.ink};color:${C.paper}}
.hero{margin:4px 18px 12px;border-radius:24px;padding:16px 20px;position:relative;background:${C.sage}}
.hero.peach{background:${C.peach}}.hero.amber{background:${C.amberWash};box-shadow:inset 0 0 0 1.5px ${C.amberLine}}
.hero .big{font-size:56px;font-weight:700;letter-spacing:-2.6px;line-height:62px}
.hero .big.m{font-size:44px;letter-spacing:-2px;line-height:50px}
.hero .sub{font-size:13px;color:${C.muted}}
.tag{display:inline-block;font-size:10px;font-weight:800;letter-spacing:1px;text-transform:uppercase;padding:3px 8px;border-radius:99px;background:${C.paper};color:${C.forestInk};margin-bottom:6px}
.tag.amber{color:${C.amberInk}}.tag.peach{color:${C.terracotta}}.tag.blue{background:${C.mineralWash};color:${C.mineralInk}}
.rows{padding:0 24px}
.row{display:flex;align-items:center;gap:10px;min-height:56px;border-bottom:1px solid ${C.line};padding:8px 0;position:relative}
.row .t{flex:1;min-width:0}.row .t b{display:block;font-size:16px;font-weight:600}.row .t small{display:block;font-size:13px;color:${C.muted};margin-top:2px}
.row .v{font-size:16px;font-weight:700;font-variant-numeric:tabular-nums}.row svg{color:${C.ink};flex:none}
.row .v.neg{color:${C.terracotta}}
.card{margin:0 18px 10px;border-radius:18px;padding:14px 16px;position:relative;display:flex;align-items:center;gap:10px}
.card .t{flex:1}.card .t span{display:block;font-size:12px;font-weight:700;letter-spacing:.6px;text-transform:uppercase}
.card .t b{display:block;font-size:30px;font-weight:700;letter-spacing:-1.2px;line-height:36px;font-variant-numeric:tabular-nums}
.card .t small{display:block;font-size:13px;color:${C.muted}}
.card.amber{background:${C.amberWash};box-shadow:inset 0 0 0 1.5px ${C.amberLine}}.card.amber .t span{color:${C.amberInk}}
.card.peach{background:${C.peach}}.card.peach .t span{color:${C.terracotta}}
.card.forest{background:${C.forestWash};box-shadow:inset 0 0 0 1.5px ${C.forestLine}}.card.forest .t span{color:${C.forestInk}}
.sec{font-size:11px;font-weight:700;letter-spacing:1px;color:${C.muted};text-transform:uppercase;padding:14px 24px 8px;display:flex;align-items:center;gap:8px}
.sec:after{content:"";flex:1;border-top:1px dashed ${C.forestLine}}
.btn{margin:10px 24px;height:48px;border-radius:99px;background:${C.sageWash};display:flex;align-items:center;justify-content:center;gap:8px;font-size:16px;font-weight:700;position:relative}
.btn.primary{background:${C.terracotta};color:${C.paper}}.btn.ghost{background:none;box-shadow:inset 0 0 0 1.5px ${C.line}}
.note{margin:8px 24px;padding:12px 14px;border-radius:14px;font-size:13px;line-height:1.4;position:relative;display:flex;gap:9px;align-items:flex-start}
.note svg{flex:none;margin-top:1px}.note b{display:block;font-size:14px;margin-bottom:2px}
.note.blue{background:${C.mineralWash};color:${C.mineralInk}}.note.amber{background:${C.amberWash};color:${C.amberInk};box-shadow:inset 0 0 0 1.5px ${C.amberLine}}
.note.green{background:${C.forestWash};color:${C.forestInk}}
.tab{position:absolute;left:0;right:0;bottom:0;height:80px;border-top:1px solid ${C.line};display:flex;justify-content:space-around;align-items:flex-start;padding-top:12px;background:${C.paper}}
.tab div{display:flex;flex-direction:column;align-items:center;gap:4px;font-size:13px;font-weight:600;color:${C.muted}}
.tab div span{display:flex;width:52px;height:28px;align-items:center;justify-content:center;border-radius:99px}
.tab div.on{color:${C.ink};font-weight:800}.tab div.on span{background:${C.sageWash}}
.bar{position:absolute;left:0;right:0;bottom:0;height:64px;background:${C.capture};display:flex;align-items:center;justify-content:space-between;padding:0 20px}
.bar .w{background:${C.paper};color:${C.ink};font-weight:700;font-size:16px;border-radius:99px;padding:11px 20px}.bar .l{color:#F2B79B;font-weight:700;font-size:16px}
.n{position:absolute;z-index:9;width:26px;height:26px;border-radius:99px;background:${C.terracotta};color:${C.paper};font:850 15px/26px system-ui,sans-serif;text-align:center;box-shadow:0 0 0 3px ${C.paper}}
.hl{box-shadow:0 0 0 2px var(--pz-color,${C.terracotta})!important;border-radius:12px}
.field{margin:0 24px 10px;display:flex;gap:8px}
.field>div{flex:1;background:${C.soft};border-radius:14px;padding:9px 12px;position:relative}
.field small{display:block;font-size:11px;font-weight:700;letter-spacing:.6px;color:${C.muted};text-transform:uppercase}
.field b{display:flex;align-items:center;justify-content:space-between;font-size:15px;font-weight:600;margin-top:2px}
.keys{display:grid;grid-template-columns:repeat(3,1fr);padding:0 24px;row-gap:6px}.keys div{text-align:center;font-size:22px;font-weight:500;height:44px;line-height:44px}
.dim{position:absolute;inset:0;background:rgba(31,53,41,.42);z-index:5}
.sheet{position:absolute;left:0;right:0;bottom:0;z-index:6;background:${C.paper};border-radius:24px 24px 0 0;padding:10px 0 26px}
.sheet .grab{width:40px;height:5px;border-radius:9px;background:${C.line};margin:0 auto 12px}
.sheet h3{margin:0 24px 6px;font-size:19px}
.opt{display:flex;align-items:center;gap:12px;padding:12px 24px;font-size:16px;position:relative}.opt small{display:block;color:${C.muted};font-size:13px}
.radio{width:22px;height:22px;border-radius:99px;box-shadow:inset 0 0 0 2px ${C.muted};flex:none}.radio.on{box-shadow:inset 0 0 0 7px ${C.ink}}
.tog{width:46px;height:28px;border-radius:99px;background:#D9DCD0;position:relative;flex:none}.tog:after{content:"";position:absolute;top:3px;left:3px;width:22px;height:22px;border-radius:99px;background:#fff;box-shadow:0 1px 2px rgba(0,0,0,.2)}
.tog.on{background:${C.forestInk}}.tog.on:after{left:21px}
.ico{width:36px;height:36px;border-radius:99px;display:flex;align-items:center;justify-content:center;flex:none}
.muted{opacity:.45}
.math{margin:2px 24px 8px;border-radius:16px;background:#fff;box-shadow:inset 0 0 0 1px ${C.line};padding:4px 16px;position:relative}
.math .row:last-child{border-bottom:0}
.eq{border-top:2px solid ${C.ink}!important}
.home{position:absolute;inset:0;background:linear-gradient(180deg,#C3CCB6,#8D9E7B)}
.apps{position:absolute;top:250px;left:26px;right:26px;display:grid;grid-template-columns:repeat(4,1fr);row-gap:26px;justify-items:center}
.app{width:62px;height:62px;border-radius:15px;background:rgba(255,251,247,.55);position:relative}
.app.z{background:${C.paper};display:flex;align-items:center;justify-content:center}
.app.z i{position:absolute;width:30px;height:20px;border-radius:5px;box-shadow:0 0 0 1.5px ${C.paper}}
.dot{position:absolute;top:-3px;right:-3px;width:14px;height:14px;border-radius:99px;background:#F2B79B;box-shadow:0 0 0 2px #fff}
.push{position:absolute;top:58px;left:12px;right:12px;background:rgba(255,251,247,.97);border-radius:22px;padding:14px 16px;box-shadow:0 10px 30px rgba(0,0,0,.18);z-index:3}
.push .h{display:flex;align-items:center;gap:8px;font-size:12px;color:${C.muted};font-weight:700;letter-spacing:.4px;text-transform:uppercase}
.push .h .app{width:22px;height:22px;border-radius:6px}.push .h .app i{width:12px;height:8px;border-radius:2px}
.push b{display:block;font-size:16px;margin-top:6px}.push p{margin:2px 0 10px;font-size:14px;color:${C.ink}}
.push .acts{display:flex;gap:8px}.push .acts span{flex:1;text-align:center;padding:9px;border-radius:99px;background:${C.sageWash};font-weight:700;font-size:14px}
`;

const sb = `<div class="sb"><span>9:41</span><i>${icon('signal',16,2.2)}${icon('wifi',16,2.2)}${icon('battery-full',18,2)}</i></div>`;
const n = (num, top, left) => `<span class="n" data-pin="${num}" style="top:${top}px;left:${left}px">${num}</span>`;
const hd = (kicker, right = '', back = false) => `<div class="hd"><div class="k">${back ? icon(back === 'x' ? 'x' : 'chevron-left', 20, 2) : ''}${kicker}</div><div class="r">${right}</div></div>`;
const tab = on => `<div class="tab">${[['Today','sun'],['Activity','list'],['Money','wallet']].map(([l,i])=>`<div class="${l===on?'on':''}"><span>${icon(i,20)}</span>${l}</div>`).join('')}</div>`;
const row = (t, s, v, after = icon('chevron-right', 18), cls = '') => `<div class="row ${cls}"><div class="t"><b>${t}</b>${s ? `<small>${s}</small>` : ''}</div>${v ? `<div class="v">${v}</div>` : ''}${after}</div>`;
const zippp = (s = 1) => `<div class="app z"><i style="background:${C.sage};transform:translate(${-4*s}px,${-5*s}px)"></i><i style="background:${C.peach};transform:translate(0,0)"></i><i style="background:${C.terracotta};transform:translate(${4*s}px,${5*s}px)"></i></div>`;
const keys = `<div class="keys">${['1','2','3','4','5','6','7','8','9','000','0','⌫'].map(k=>`<div>${k}</div>`).join('')}</div>`;

// Each screen is 390×844, like the prototype device frame.
export const screens = {
  'money-after': sb + hd('Money', '<span class="chip">this cycle ' + icon('chevron-down', 14, 2.2) + '</span>') + `
    <div class="hero" style="padding-bottom:12px"><span class="tag">Now</span><div class="big">2.840.000</div><div class="sub">what you have now, across 3 wallets</div>${n(1,12,322)}</div>
    <div class="rows" style="margin:-4px 0 6px">${row('Wallets','BCA, GoPay, Cash','')}</div>
    <div class="card amber"><div class="t"><span>Left to use until 25 Dec</span><b>2.040.000</b><small>2.840.000 minus 800.000 for 2 bills</small></div>${icon('chevron-right',18)}${n(2,-10,322)}</div>
    <div class="card peach"><div class="t"><span>Spent this cycle</span><b>346.000</b><small>${thisCycle}</small></div>${icon('chevron-right',18)}${n(3,-10,322)}</div>
    <div class="sec">Set aside · not part of this cycle</div>
    <div class="card forest"><div class="t"><span>Saved</span><b>1.500.000</b><small>Bali, Mar 2027</small></div>${icon('chevron-right',18)}${n(4,-10,322)}</div>
    <div class="btn">${icon('plus',18)} Record income</div>
    ` + tab('Money'),

  'money-picker': sb + hd('Money', '<span class="chip">this cycle ' + icon('chevron-down', 14, 2.2) + '</span>') + `
    <div class="hero"><span class="tag">Now</span><div class="big">2.840.000</div><div class="sub">what you have now, across 3 wallets</div></div>
    <div class="card peach"><div class="t"><span>Spent this cycle</span><b>346.000</b><small>${thisCycle}</small></div></div>
    <div class="dim"></div>
    <div class="sheet"><div class="grab"></div><h3>Show spending for</h3>
      <div class="opt"><span class="radio on"></span><div>This cycle<small>${thisCycle}</small></div>${n(1,14,330)}</div>
      <div class="opt"><span class="radio"></span><div>Last cycle<small>${lastCycle}</small></div></div>
      <div class="opt"><span class="radio"></span><div>Choose a month<small>Any month you have records for</small></div>${icon('chevron-right',18)}</div>
      <div class="note blue" style="margin-top:12px">${icon('info',18)}<div><b>Balances always show today</b>The picker changes spending only. It does not move money.</div>${n(2,-12,318)}</div>
    </div>`,

  'money-last-cycle': sb + hd('Money', '<span class="chip on">last cycle ' + icon('chevron-down', 14, 2.2) + '</span>') + `
    ${n(1,88,350)}
    <div class="note blue" style="margin:0 18px 10px">${icon('info',18)}<div><b>Viewing ${lastCycle}</b>Back to this cycle</div></div>
    <div class="hero"><span class="tag">Today</span><div class="big">2.840.000</div><div class="sub">still today's balance, across 3 wallets</div>${n(2,12,322)}</div>
    <div class="card peach hl pz-action"><div class="t"><span>Spent last cycle</span><b>410.000</b><small>${lastCycle}</small></div>${icon('chevron-right',18)}${n(3,-10,322)}</div>
    <div class="card amber muted"><div class="t"><span>Left to use</span><b style="font-size:18px;letter-spacing:0;line-height:24px">Only for this cycle</b><small>A forecast looks forward, not back</small></div></div>
    <div class="sec">Set aside · not part of any cycle</div>
    <div class="card forest"><div class="t"><span>Saved</span><b>1.500.000</b><small>Today</small></div>${icon('chevron-right',18)}</div>
    <div class="btn">${icon('plus',18)} Record income</div>
    ` + tab('Money'),

  'left-to-use': sb + hd('Left to 25 Dec', '', true) + `
    <div class="hero amber"><span class="tag amber">Forecast</span><div class="big">2.040.000</div><div class="sub">left to use until payday, 25 Dec</div></div>
    <div class="math">${n(1,-12,312)}
      ${row('In your wallets now','BCA, GoPay, Cash','2.840.000','')}
      <div class="row"><div class="t"><b>Bills due before payday</b><small>2 bills, not paid yet</small></div><div class="v neg">− 800.000</div></div>
      <div class="row eq"><div class="t"><b>Left to use</b></div><div class="v">2.040.000</div></div>
    </div>
    <div class="note amber">${icon('info',18)}<div><b>A forecast, not spending</b>Nothing has been spent yet. The bills are only planned.</div>${n(2,-12,310)}</div>
    <div class="btn">See the 2 bills ${icon('chevron-right',18)}${n(3,-10,318)}</div>`,

  'bills-to-pay': sb + hd('Bills to pay', '800.000 in bills', true) + `
    <div class="sec" style="padding-top:4px">Before payday · 25 Dec</div>
    <div class="rows">
      <div class="row"><div class="ico" style="background:${C.peach}">${icon('calendar',18)}</div><div class="t"><b>Electricity</b><small>Due 2 Dec · not paid</small></div><div class="v">450.000</div>${icon('chevron-right',18)}</div>
      <div class="row"><div class="ico" style="background:${C.peach}">${icon('calendar',18)}</div><div class="t"><b>Internet</b><small>Due 5 Dec · not paid</small></div><div class="v">350.000</div>${icon('chevron-right',18)}</div>
      <div class="row eq" style="border-bottom:0"><div class="t"><b>Counted in Left to use</b></div><div class="v">800.000</div>${n(1,-12,200)}</div>
    </div>
    <div class="note amber" style="margin-top:14px">${icon('info',18)}<div><b>Due, not spent</b>Marking a bill paid records one expense. It is not taken off twice.</div>${n(2,-12,310)}</div>
    <div class="bar"><span></span><span class="w">Add a bill</span></div>`,

  'wallets-after': sb + hd('Wallets', 'saved 1.500.000', true) + `
    <div class="hero"><div class="big">2.840.000</div><div class="sub">across 3 wallets</div></div>
    <div class="rows" style="margin-top:6px">
      <div class="note green" style="margin:0 0 6px">${icon('info',18)}<div>Tap a wallet to see its history. Tap the pencil to edit it.</div>${n(1,-12,282)}</div>
      ${['BCA:2.100.000','GoPay:640.000','Cash:100.000'].map((s,i)=>{const [w,v]=s.split(':');return `<div class="row ${w==='Cash'?'hl pz-action':''}" style="${w==='Cash'?'padding-left:10px;padding-right:6px':''}"><div class="t"><b>${w}</b><small>See history</small></div><div class="v">${v}</div>${icon('chevron-right',18)}<span style="width:1px;height:28px;background:${C.line}"></span><span class="ico" style="width:32px;height:32px;background:${C.soft}">${icon('pencil',16)}</span>${w==='Cash'?n(2,-12,-14):''}</div>`;}).join('')}
    </div>
    <div class="btn">${icon('plus',18,2.2)} Add account</div>` + tab('Money'),

  'activity-cash': sb + `<div class="hd"><div class="k">Activity</div><div style="display:flex;gap:6px;position:relative"><span class="chip">this cycle ${icon('chevron-down',14,2.2)}</span><span class="chip on">Cash ${icon('x',14,2.4)}</span>${n(1,26,118)}</div></div>
    <div class="hero peach"><div class="big">55.000</div><div class="sub">spent from Cash this cycle</div></div>
    <div class="sec" style="padding-top:6px">Today</div>
    <div class="rows">${row('Lunch, Warung Bu Sri','12:10 · Cash','50.000')}</div>
    <div class="sec">Yesterday</div>
    <div class="rows">${row('Parking','17:45 · Cash','5.000')}</div>
    <div class="note green" style="margin-top:18px">${icon('wallet',18)}<div><b>Cash in ZIPPP: 100.000</b>Does that match your wallet? Count your cash</div>${n(2,-12,310)}</div>` + tab('Activity'),

  'edittx-after': sb + hd('Edit transaction', '', 'x') + `
    <div style="padding:6px 24px 0"><div style="font-size:11px;font-weight:700;letter-spacing:1px;color:${C.muted}">WHAT FOR</div><div style="font-size:22px;padding:4px 0 8px;border-bottom:1px solid ${C.line}">Lunch, Warung Bu Sri</div></div>
    <div style="display:flex;gap:8px;padding:12px 24px">${['Food','Groceries','Transport'].map((c,i)=>`<span class="chip${i?'':' on'}" style="padding:9px 14px">${c}</span>`).join('')}</div>
    <div class="field" style="position:relative">${n(1,-16,-18)}
      <div class="hl pz-client">${'<small>Date</small><b>1 Dec ' + icon('calendar',16) + '</b>'}</div>
      <div class="hl pz-client"><small>Time</small><b>12:10 ${icon('clock',16)}</b></div>
      <div><small>Wallet</small><b>Cash ${icon('chevron-down',16)}</b></div>
    </div>
    <div class="note amber" style="margin:0 24px 10px">${icon('info',18)}<div><b>Check first</b>Bagas could change the wallet but not the date or time. Test both in the prototype and Expo.</div>${n(2,-12,310)}</div>
    <div class="hero peach" style="margin:0 18px"><div style="font-size:11px;font-weight:700;letter-spacing:1px;color:${C.muted}">AMOUNT</div><div class="big">50.000</div></div>
    <div style="height:10px"></div>${keys}
    <div class="bar"><span class="l">Cancel</span><span class="w">Save</span></div>`,

  'count-cash': sb + hd('Count your cash', '', 'x') + `
    <div class="rows">${row('Recorded in ZIPPP','Cash wallet','100.000','')}</div>
    <div class="hero peach" style="margin-top:14px"><div style="font-size:11px;font-weight:700;letter-spacing:1px;color:${C.muted}">CASH IN YOUR HAND</div><div class="big">70.000</div>${n(1,12,322)}</div>
    <div class="note green">${icon('info',18)}<div>Just count what you have. You do not need to remember what you bought.</div>${n(2,-12,310)}</div>
    <div style="height:6px"></div>${keys}
    <div class="bar"><span></span><span class="w">Compare</span></div>`,

  'cash-difference': sb + hd('Count your cash', '', true) + `
    <div class="hero amber"><span class="tag amber">Difference</span><div class="big">30.000</div><div class="sub">less cash than recorded</div></div>
    <div class="math">
      ${row('Recorded in ZIPPP','','100.000','')}
      ${row('You counted','','70.000','')}
      <div class="row eq"><div class="t"><b>Difference</b></div><div class="v neg">− 30.000</div></div>
    </div>
    <div class="note green">${icon('circle-check',18)}<div><b>No guessing</b>ZIPPP will not invent a shop, date or category for the missing money.</div>${n(1,-12,310)}</div>
    <div class="btn primary">Save one adjustment${n(2,-10,318)}</div>
    <div class="btn ghost">Not now, change nothing</div>
    <div class="note amber">${icon('info',18)}<div><b>Not decided yet</b>Does an adjustment count as spending? Owner to decide.</div>${n(3,-12,310)}</div>`,

  'cash-after': sb + `<div class="hd"><div class="k">Activity</div><div style="display:flex;gap:6px"><span class="chip">this cycle ${icon('chevron-down',14,2.2)}</span><span class="chip on">Cash ${icon('x',14,2.4)}</span></div></div>
    <div class="hero"><span class="tag">Cash now</span><div class="big">70.000</div><div class="sub">matches what you counted</div>${n(1,12,322)}</div>
    <div class="sec" style="padding-top:6px">Today</div>
    <div class="rows">
      <div class="row hl pz-ops" style="padding-left:10px;padding-right:8px"><div class="ico" style="background:${C.soft}">${icon('scale',18)}</div><div class="t"><b>Balance adjustment</b><small>From counting cash · not a purchase</small></div><div class="v">− 30.000</div>${n(2,-12,-14)}</div>
      ${row('Lunch, Warung Bu Sri','12:10 · Cash','50.000')}
    </div>
    <div class="note blue" style="margin-top:14px">${icon('info',18)}<div>Tracking starts again from here. Past days stay as they are.</div>${n(3,-12,310)}</div>` + tab('Activity'),

  'settings-reminders': sb + hd('Settings', '', true) + `
    <div class="sec" style="padding-top:2px">Reminders</div>
    <div class="rows">
      <div class="row"><div class="ico" style="background:${C.peach}">${icon('calendar',18)}</div><div class="t"><b>Bill reminders</b><small>The day before a bill is due</small></div><span class="tog on"></span></div>
      <div class="row hl pz-client" style="padding-left:8px;padding-right:8px"><div class="ico" style="background:${C.sageWash}">${icon('bell',18)}</div><div class="t"><b>Check-in nudge</b><small>A gentle note to open ZIPPP</small></div><span class="tog"></span>${n(1,-12,-14)}</div>
      <div class="row muted"><div class="ico">${icon('clock',18)}</div><div class="t"><b>How often</b><small>Not set</small></div>${icon('chevron-right',18)}</div>
    </div>
    <div class="note green" style="margin-top:14px">${icon('circle-check',18)}<div><b>Off until you turn it on</b>No streaks. No counting missed days. Turn it off any time.</div>${n(2,-12,310)}</div>
    <div class="sec">Other</div>
    <div class="rows">${row('Payday','25th of each month','')}${row('Your Sheet','open in Sheets','')}</div>`,

  'nudge': `<div class="home"></div>${sb.replace('class="sb"','class="sb" style="position:relative;z-index:2"')}
    <div class="push"><div class="h"><span style="display:inline-flex;width:22px;height:22px;border-radius:6px;background:${C.terracotta}"></span>ZIPPP · now</div><b>Ready for a quick check-in?</b><p>Start from today. No need to catch up.</p><div class="acts"><span>Open</span><span>Turn off nudges</span></div>${n(1,-12,328)}</div>
    <div class="apps">${Array.from({length:16},(_,i)=>i===5?`<div style="position:relative">${zippp()}<span class="dot"></span>${n(2,-16,-18)}</div>`:'<div class="app"></div>').join('')}</div>`,
};

const sha = buf => createHash('sha256').update(buf).digest('hex');
export async function renderFeedbackMockups() {
  const { chromium } = await import('playwright-core');
  const { chromiumExecutable } = await import('./render.mjs');
  fs.mkdirSync(outDir, { recursive: true });
  const browser = await chromium.launch({ executablePath: chromiumExecutable(), args: ['--disable-gpu','--disable-background-networking', '--proxy-server=http://127.0.0.1:9'] });
  const assets = {};
  try {
    const page = await browser.newPage({ offline: true, viewport: { width: 390, height: 844 }, deviceScaleFactor: 2 });
    await page.route(/^https?:/, r => r.abort());
    for (const [id, body] of Object.entries(screens)) {
      const pins = [...body.matchAll(/data-pin="(\d+)"/g)].map(([,pin])=>Number(pin));
      if (pins.some((pin,i)=>pin!==i+1 || roleForPin(id,pin)==='context')) throw new Error(`Unmapped or out-of-order mockup pins: ${id}`);
      await page.setContent(`<!doctype html><html><head><meta charset="utf-8"><style>${themeCss}${css}${pinCss(id)}</style></head><body>${body}</body></html>`);
      const overflow = await page.evaluate(() => document.body.scrollHeight > 844 || document.body.scrollWidth > 390);
      if (overflow) throw new Error(`Mockup ${id} overflows the 390×844 frame`);
      const buf = await page.screenshot({ type: 'jpeg', quality: 82 });
      fs.writeFileSync(new URL(`${id}.jpg`, outDir), buf);
      assets[id] = sha(buf);
    }
  } finally { await browser.close(); }
  fs.writeFileSync(new URL('stamp.json', outDir), JSON.stringify({ inputs: mockupInputs(), assets }, null, 2) + '\n');
  console.log(`Mockups: rendered ${Object.keys(assets).length} screens at 390×844 @2x.`);
}

if (process.argv[1] && fileURLToPath(import.meta.url) === fs.realpathSync(process.argv[1])) await renderFeedbackMockups();
