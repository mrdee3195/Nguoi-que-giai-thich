import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {moTrinhDuyet} from '../trinh-duyet.mjs';
import {atomic,readJSON,digest} from './catalog.mjs';
import {service,compile} from './server.mjs';
import {check,actions} from './actions14/catalog.js';
const root=fileURLToPath(new URL('../../',import.meta.url)),parent=fs.realpathSync(path.join(root,'VIDEO'));
const folder=fs.mkdtempSync(path.join(parent,'actions14-'));
const dir=path.join(root,'luu-tam/v14/actions');fs.mkdirSync(dir,{recursive:true});
let browser,server;
try{
 console.log('PID',process.pid,path.basename(folder));
 assert.equal(Object.keys(actions).filter(c=>c[0]!=='N').length,33);assert.equal(Object.keys(actions).filter(c=>c[0]==='N').length,11);
 for(const v of [null,{code:'../x'},{code:'D22',start:-1},{code:'D02',speed:0},{code:'D05',skin:'x'}])assert.throws(()=>check(v));
 execFileSync('python',['-I','-X','utf8',path.join(root,'dong-co/scripts/khoi_tao.py'),'video',root,path.basename(folder)],{stdio:'pipe'});
 const read=()=>readJSON(path.join(folder,'timeline-v9.json'));
 const old=read(),s=old.shots[0];
 const id=Object.keys(s.actors)[0];
 console.log('fixture',s.id,id,s.a,s.b);
 const edit={version:11,shots:{[s.id]:{actors:{[id]:{action14:{code:'D23'}}}}}};
 const side=path.join(folder,'mrdee.json');
 atomic(side,edit);compile(folder);
 const p=read(),next=p.shots.find(x=>x.id===s.id);
 assert.ok(next.inputs11['../../dong-co/mrdee/actions14/D23.js']);
 assert.notEqual(s.cacheKey,next.cacheKey);
 assert.equal(p.ready,false);
 for(const [i,x] of p.shots.entries())if(x.id!==s.id)assert.equal(x.cacheKey,old.shots[i].cacheKey);
 console.log('PASS isolated compiler and cache');
 server=service();await new Promise(ok=>server.listen(0,'127.0.0.1',ok));
 browser=await moTrinhDuyet(1360,850);
 const page=await browser.newPage(),errors=[];
 page.on('pageerror',e=>{errors.push(e.message);console.log(e.stack)});
 page.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,240))});
 await page.goto('http://127.0.0.1:'+server.address().port+'/?id=VIDEO%2F'+path.basename(folder)+'&proxy=1');
 await page.waitForFunction(()=>document.querySelector('#loading')?.hidden,{timeout:45000});
 await page.click('#tabs [data-tab="Nhân vật"]');
 const ui=await page.$eval('#panel',el=>el.textContent);
 assert.ok(ui.includes('Kho động tác V14')&&ui.includes('D15C'),ui.slice(0,200));
 const fixture=await page.evaluate(async({s,id})=>{
  const w=document.getElementById('view').contentWindow,app=w.mrdee;
  const pics=[];
  for(const val of [null,{code:'D23'},null]){
   await app.change({version:11,shots:val?{[s.id]:{actors:{[id]:{action14:val}}}}:{}});
   app.seek((s.a+Math.min(s.b-s.a-1,40))/30);
   pics.push(app.canvas.toDataURL('image/jpeg',.91).split(',')[1]);
  }
  return pics;
 },{s,id});
 for(const [i,x] of fixture.entries())fs.writeFileSync(path.join(dir,'studio'+i+'.jpg'),Buffer.from(x,'base64'));
 assert.equal(new Set(fixture.map(x=>digest(x))).size,2);
 assert.equal(fixture[0],fixture[2]);
 console.log('PASS live V14 change and reset');
 await page.evaluate(async({s,id})=>{
   const app=document.getElementById('view').contentWindow.mrdee;
   const cfg={version:11,shots:{[s.id]:{actors:{[id]:{}}}}};
   for(const code of Object.keys(app.actions14)){
     {
       cfg.shots[s.id].actors[id].action14={code,speed:2};
       await app.change(cfg);
       app.seek((s.a+Math.min(s.b-s.a-1,36))/30);
     }
   }
   await app.change({version:11,shots:{}});
 },{s,id});
 console.log('PASS 44 live Studio actions');
 const view=page.frames().find(f=>f.url().includes('video.html'));
 const counts=await view.evaluate(async()=>{
  const {load,drawAction}=await import('/dong-co/mrdee/actions14/player.js');
  const codes=Object.keys(window.mrdee.actions14).filter(c=>c[0]!=='N').sort();
  const board=document.createElement('canvas');board.width=1200;board.height=7*205;
  const b=board.getContext('2d');b.fillStyle='#f0e3ca';b.fillRect(0,0,1200,board.height);
  const c=document.createElement('canvas');c.width=300;c.height=360;
  const g=c.getContext('2d'),spec={body:{color:'#d76537',dark:'#87311c'},seed:4};
  let count=0;
  for(const [i,code] of codes.entries()){
   const asset=await load(code),n=asset.frames.length;
   {const si=0;
    for(let f=0;f<n;f++){
     const [r]=asset.frames[f];
     if(!r.feet[-1]||!r.feet[1]||!r.head||!r.hip||r.hands.length!==2)throw Error(code+f);

     g.clearRect(0,0,300,360);
     drawAction(g,spec,{x:150,y:330,D:89,anim:{},expr:'neutral'},asset,f,{code});
     if(!g.getTransform().isIdentity)throw Error('matrix '+code);
     count++;
     if(f===75){
       g.clearRect(0,0,300,360);
       drawAction(g,spec,{x:150,y:330,D:89,anim:{},expr:'neutral'},asset,f,{code,props:false});
       g.clearRect(0,0,300,360);
       drawAction(g,spec,{x:150,y:330,D:89,anim:{},expr:'neutral'},asset,f,{code});
     }
     if(f===75){
      const x=i%5*240,y=Math.floor(i/5)*205;
      b.drawImage(c,x+si*120,y+21,120,165);
      b.fillStyle='#193139';b.font='bold 15px sans-serif';b.fillText(code,x+96,y+19);
      b.fillRect(x,y+198,238,1);
     }
    }
   }
  }
  return {count,image:board.toDataURL('image/jpeg',.9).split(',')[1]};
 });
 fs.writeFileSync(path.join(dir,'check.jpg'),Buffer.from(counts.image,'base64'));
 assert.deepEqual(errors,[]);
 console.log('PASS',counts.count,'renders, 33 actions');
}finally{
 if(browser)await browser.close();
 if(server){server.closeAllConnections();server.close()}
 const real=fs.realpathSync(folder);
 assert.equal(path.dirname(real),parent);assert.match(path.basename(real),/^actions14-[a-z0-9]+$/i);
 fs.rmSync(real,{recursive:true,maxRetries:2});
}
