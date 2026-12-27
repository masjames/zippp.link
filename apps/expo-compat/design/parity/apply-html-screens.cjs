const fs=require('node:fs');
const path=require('node:path');
const base=path.resolve(__dirname,'..');
const screens=JSON.parse(fs.readFileSync(path.join(__dirname,'html-v08/measured-screens.json'),'utf8'));
const doc=JSON.parse(fs.readFileSync(path.join(base,'ZIPPP-RN-Parity.pen'),'utf8'));
const commands=[];
for(let i=0;i<screens.length;i++){
 const screen=screens[i];
 const root=doc.children.find(n=>n.name.startsWith(String(i+1).padStart(2,'0')+' /'));
 const input=`const root=${JSON.stringify(root.id)};Update(root,{placeholder:true,layout:'none',width:400,height:${screen.height},fill:'#fffbf7',cornerRadius:0,strokeWidth:0,clip:true,context:${JSON.stringify('HTML v0.8 / '+screen.key+' · Chromium-measured 400px · 17 Nov 2026')}});const old=Get(root,{depth:1}).children||[];const data=${JSON.stringify(screen.node.children)};for(let i=0;i<data.length;i++){if(old[i])Replace(old[i].id,data[i]);else Insert(root,data[i]);}for(let i=data.length;i<old.length;i++)Delete(old[i].id);Update(root,{placeholder:false});Print(root,${JSON.stringify(screen.key)});`;
 commands.push('execute('+JSON.stringify({description:'Match '+screen.title+' to rendered HTML',input})+')');
}
commands.push('save()');
commands.push('exit()');
fs.writeFileSync(path.join(__dirname,'html-v08/apply.commands'),commands.join('\n')+'\n');
