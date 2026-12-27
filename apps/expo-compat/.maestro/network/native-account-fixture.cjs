const {createServer}=require('node:http');
const state={paired:0,checks:0,creates:0,logout:0,revoked:false};
const sheetSetup = process.argv.includes('--sheet-setup');
let workspaceTitle = sheetSetup ? null : 'Synthetic paired workbook';
const fake='synthetic-native-loopback';
const device='fixture-device-a';
createServer(async (req,res)=>{
  const send=(status,body)=>res.writeHead(status,{'Content-Type':'application/json','Cache-Control':'no-store'}).end(JSON.stringify(body));
  if(req.url==='/health') return send(200,{ok:true});
  if(req.url==='/__fixture/results') return send(200,state);
  if(req.url==='/api/auth/pair/claim' && req.method==='POST'){
    let raw=''; for await(const chunk of req) raw+=chunk;
    let body; try {body=JSON.parse(raw);} catch{return send(400,{ok:false});}
    if(state.paired ||body.pairing_code!=='ABCD1234'||body.platform!=='android') return send(401,{ok:false,code:'INVALID_PAIRING_CODE'});
    state.paired++;
    return send(200,{ok:true,token:fake,expires_at:Math.floor(Date.now()/1000)+1800,device:{id:device},workspace:{spreadsheet_name:'Unverified'}});
  }
  if(req.headers.authorization!==`Bearer ${fake}`||state.revoked||!state.paired) return send(401,{ok:false,code:'DEVICE_REVOKED'});
  if(req.url==='/api/auth/mobile/me' && req.method==='GET'){
    state.checks++;
    return send(200,{ok:true,device_id:device,workspace:workspaceTitle ? {ready:true,spreadsheet_title:workspaceTitle} : null});
  }
  if(req.url==='/api/sheets/native-setup' && req.method==='POST' && sheetSetup){
    if(workspaceTitle) return send(409,{ok:false,code:'WORKSPACE_EXISTS'});
    let raw=''; for await(const chunk of req) raw+=chunk;
    let body; try {body=JSON.parse(raw);} catch{return send(400,{ok:false});}
    if(body?.sheetName!=='Native QA Workbook') return send(400,{ok:false,code:'INVALID_REQUEST'});
    state.creates++;
    workspaceTitle='[zippp] Native QA Workbook';
    return send(201,{ok:true,workspaceTitle});
  }
  if(req.url==='/api/auth/logout' && req.method==='POST'){
    state.logout++; state.revoked=true;
    return send(200,{ok:true});
  }
  return send(404,{ok:false});
}).listen(4320,'127.0.0.1');
