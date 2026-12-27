const fs = require('node:fs');
const path = require('node:path');
const { chromium } = require('playwright');
const crypto = require('node:crypto');
const base = path.resolve(__dirname, '..');
const source = path.resolve(base, '../../../ZIPPP-Pivot-Kit/reference/ZIPPP-Prototype-v0.8.html');
const out = path.join(__dirname, 'html-v08');
fs.mkdirSync(out, { recursive: true });
fs.mkdirSync(path.join(base, 'assets/html-v08'), { recursive: true });
(async () => {
 const browser = await chromium.launch({headless: true});
 const page = await browser.newPage({ viewport: {width:1280,height:844}, deviceScaleFactor:2 });
 await page.clock.install({time:new Date('2026-11-17T12:00:00')});
 await page.goto('file://' + source);
 await page.evaluate(() => { localStorage.clear(); state=defaultState(); app.render(); });
 await page.addStyleTag({ content: '.page{padding:0;margin:0;max-width:none}.intro,.flowbox,.left,.deskhead,.demo-note,.tinybar,.all,.page>section:not(.workbench){display:none!important}.workbench,.workright,.preview-row{display:block}.handset{width:400px;border:0;border-radius:0}.app-shell{height:844px;min-height:844px}.app-main{scrollbar-width:none}*{animation:none!important}' });
 const screens = await page.evaluate(() => SCREENS.map(s=>[s[0],s[1]]));
 const results=[];
 for (let index=0;index<screens.length;index++) {
  const [key,title]=screens[index];
  await page.evaluate(({key,image})=>{state.receipts=[];if(key==='inbox'||key==='receiptReview'){state.receipts=[{id:'parity-sample',createdAt:Date.now(),status:'ready',source:'sample',image,amount:95000,merchant:'Groceries',category:'Other',date:today()}];app.selectedReceipt='parity-sample';}app.screen=key;app.render();}, {key,image:'file://'+path.join(base,'assets/sample-receipt.png')});
  await page.evaluate(async()=>{await Promise.all([...document.querySelectorAll('#live img')].map(i=>i.decode().catch(()=>{})));});
  const height=await page.evaluate(()=>{const shell=document.querySelector('#live .app-shell'),main=shell.querySelector('.app-main'); const extra=Math.max(0,main.scrollHeight-main.clientHeight); shell.style.height=(844+extra)+'px'; return shell.getBoundingClientRect().height;});
  await page.locator('#live .app-shell').screenshot({path:path.join(out,`${String(index+1).padStart(2,'0')}-${key}.png`)});
  await page.evaluate(()=>window.scrollTo(0,0));
  const data=await page.evaluate(()=>{
   const root=document.querySelector('#live .app-shell'); let asset=0;
   const num=v=>parseFloat(v)||0;
   const color=v=>{const m=v.match(/[\d.]+/g);if(!m)return v;if(m.length===4&&+m[3]===0)return null;return '#'+m.slice(0,3).map(x=>Math.round(+x).toString(16).padStart(2,'0')).join('')+(m.length===4?Math.round(+m[3]*255).toString(16).padStart(2,'0'):'');};
   const font=s=>s.fontFamily.startsWith('-apple-system')?'Arial':s.fontFamily.split(',')[0].replaceAll('"','');
   function walk(el, parentRect) {
    const s=getComputedStyle(el),r=el.getBoundingClientRect();
    if(s.display==='none'||s.visibility==='hidden'||+s.opacity===0||r.width===0||r.height===0)return null;
    const name=el.getAttribute('aria-label')||el.className?.baseVal||el.className||el.tagName.toLowerCase();
    const node={type:'frame',name:String(name),context:el.tagName.toLowerCase(),x:r.x-parentRect.x,y:r.y-parentRect.y,width:r.width,height:r.height,layout:'none',children:[]};
    const bg=color(s.backgroundColor);if(bg)node.fill=bg;
    const borders=['Top','Right','Bottom','Left'].map(k=>num(s['border'+k+'Width']));
    if(borders.some(Boolean)){node.stroke=color(s.borderTopWidth!=='0px'?s.borderTopColor:s.borderBottomColor)||'#ded5cb';node.strokeWidth={top:borders[0],right:borders[1],bottom:borders[2],left:borders[3]};node.strokeAlignment='inner';}
    const radius=['TopLeft','TopRight','BottomRight','BottomLeft'].map(k=>num(s['border'+k+'Radius']));if(radius.some(Boolean))node.cornerRadius=radius;
    if(+s.opacity!==1)node.opacity=+s.opacity;
    const raster = el.tagName.toLowerCase()==='svg'||el.matches('.brand-mark,.home-today,.camera-area,.shutter,.switch,.progress,.chartrow .bar')||el.tagName==='IMG';
    if(raster){const aid='asset-'+(++asset);el.setAttribute('data-parity-asset',aid);node.asset=aid;node.children=[];return node;}
    if(el.matches('input,select,textarea')){
     if(el.type==='radio'||el.type==='checkbox'||el.type==='hidden')return null;
     let value=el.tagName==='SELECT'?el.options[el.selectedIndex]?.text||'':el.value||el.placeholder||'';
     if(el.type==='date'&&el.value){const [y,m,d]=el.value.split('-');value=d+'/'+m+'/'+y;}
     const left=num(s.paddingLeft)+num(s.borderLeftWidth),right=num(s.paddingRight)+num(s.borderRightWidth);
     const line=num(s.lineHeight)||num(s.fontSize)*1.2;
     node.children.push({type:'text',name:'Value · '+(el.name||value),content:value,x:left,y:(r.height-line)/2,width:Math.max(1,r.width-left-right),height:line,textGrowth:'fixed-width-height',fontFamily:font(s),fontSize:num(s.fontSize),fontWeight:Number(s.fontWeight)>500?'700':'400',lineHeight:line/num(s.fontSize),textAlign:s.textAlign==='center'?'center':'left',fill:color(el.value||el.tagName==='SELECT'?s.color:getComputedStyle(el,'::placeholder').color)||'#777b70'});
     if(el.tagName==='SELECT'&&s.appearance!=='none')node.children.push({type:'icon',name:'Select indicator',library:'lucide',icon:'chevron-down',x:r.width-18,y:(r.height-12)/2,width:12,height:12,fill:color(s.color)});
     return node;
    }
    for(const child of el.childNodes){
     if(el.tagName==='DETAILS'&&!el.open&&child.nodeName!=='SUMMARY')continue;
     if(child.nodeType===1){const c=walk(child,r);if(c)node.children.push(c);}
     else if(child.nodeType===3&&child.textContent.trim()){
      const text=child.textContent;let groups=[];
      for(let i=0;i<text.length;i++){const range=document.createRange();range.setStart(child,i);range.setEnd(child,i+1);const cr=range.getBoundingClientRect();if(!cr.width||!cr.height)continue;const last=groups.at(-1);if(last&&Math.abs(last.y-cr.y)<.5){last.content+=text[i];last.right=cr.right;}else groups.push({content:text[i],x:cr.x,y:cr.y,right:cr.right,height:cr.height});}
      for(const g of groups){if(!g.content.trim())continue;node.children.push({type:'text',name:g.content.trim().slice(0,70),content:g.content,x:g.x-r.x,y:g.y-r.y,width:g.right-g.x+.4,height:g.height,textGrowth:'auto',fontFamily:font(s),fontSize:num(s.fontSize),fontWeight:Number(s.fontWeight)>500?'700':'400',fontStyle:s.fontStyle,lineHeight:g.height/num(s.fontSize),letterSpacing:num(s.letterSpacing),fill:color(s.color),...(s.textDecorationLine.includes('underline')?{underline:true}:{})});}
     }
    }
    return node;
   }
   return walk(root,root.getBoundingClientRect());
  });
  async function assets(node){
   if(node.asset){const assetName=`${key}-${node.asset}.png`;await page.locator(`[data-parity-asset="${node.asset}"]`).screenshot({path:path.join(base,'assets/html-v08',assetName)});node.fill={type:'image',url:'./assets/html-v08/'+assetName,mode:'stretch'};delete node.asset;delete node.stroke;delete node.strokeWidth;delete node.cornerRadius;}
   for(const c of node.children||[])await assets(c);
  }
  await assets(data);
  results.push({key,title,height,node:data});
  console.log(key,height);
 }
 fs.writeFileSync(path.join(out,'measured-screens.json'),JSON.stringify(results,null,2));
 fs.writeFileSync(path.join(out,'source.json'),JSON.stringify({source,sha256:crypto.createHash('sha256').update(fs.readFileSync(source)).digest('hex'),viewport:{width:400,minimumHeight:844},date:'2026-11-17',screens:screens.map(s=>s[0])},null,2));
 await browser.close();
})();
