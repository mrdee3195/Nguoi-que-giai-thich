// node dong-co/mrdee/test-dep14.mjs [--gpu]
import assert from 'node:assert/strict';import fs from 'node:fs';import path from 'node:path';import {fileURLToPath} from 'node:url';import {execFileSync} from 'node:child_process';
import {check14Dep,MAU} from './dep14.js';
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'../..');
{const cam=(x,z)=>({eye:[x,1.4,z],look:[0,1,0]}),mk=(x)=>({dep14:{mau:'am',nen:.8},warnings:[],shots:[1,2,3,4,5].map(i=>({id:'C'+i,camera:cam(x,4),...(i===2?{dep:{mau:'dem'}}:{})}))});
 const a=mk(.2);check14Dep(a,'x');assert.equal(a.warnings.length,1);assert.deepEqual(a.shots[1].dep,{mau:'dem',nen:.8});assert.equal(a.shots[0].inputs11['../../dong-co/mrdee/dep14.js'],'x');
 const b=mk(1.5);check14Dep(b,'x');assert.equal(b.warnings.length,0);
 for(const bad of [{mau:'lạ'},{nen:9},{sai:1},{huong:[1,.1,0]}]){const c=mk(1);c.shots[0].dep=bad;assert.throws(()=>check14Dep(c,'x'))}
 assert(Object.keys(MAU).length===5);console.log('PASS · khai báo, cảnh báo góc thẳng')}
if(process.argv.includes('--gpu')){
 const {service}=await import('./server.mjs'),{moTrinhDuyet}=await import('../trinh-duyet.mjs');
 const parent=fs.realpathSync(path.join(root,'VIDEO')),dir=fs.mkdtempSync(path.join(parent,'dep14-test-')),id=path.basename(dir),file=f=>path.join(dir,f),read=f=>JSON.parse(fs.readFileSync(file(f),'utf8')),write=(f,x)=>fs.writeFileSync(file(f),typeof x==='string'?x:JSON.stringify(x));
 let server,browser;
 try{
  execFileSync('python',['-I','-X','utf8','dong-co/scripts/khoi_tao.py','video','.',id],{cwd:root,windowsHide:true});
  const html=fs.readFileSync(file('video.html'),'utf8').replaceAll('\r\n','\n');assert.match(html,/^ {2}dep14\(api\);\n {2}await/m);assert.match(html,/api\.dep14\.gan\(\);\n\s*truot14\(api\);/);
  const src=read('ke-hoach-v9.json'),cam=x=>({eye:[x+1.2,1.6,4],look:[x,.8,0],fov:42,hold:true}),vai=x=>({an:{pos:[x,0,0],expr:'neutral'}});
  assert.equal(src.dep14.mau,'tuoi');
  Object.assign(src,{duration:9,cast:{an:{identity:'an'}},props:{},events:[],anchors:{},gallops:[],ambience:[],rooms14:{},shots:[
   {id:'A',start:0,room:'khu',time:'day',purpose:'Giữa',show:[],actors:vai(0),camera:cam(0),dep:{huong:[-2,3,-3]}},
   {id:'T',start:2.5,truot:{via:[5.5,2.4,9]}},
   {id:'B',start:6,room:'khu',time:'sunset',purpose:'Xa mười hai mét',show:[],actors:{be:{pos:[12,0,0],expr:'neutral'}},camera:cam(12),dep:{mau:'chieu',nen:.7}}]});
  src.cast={an:{identity:'an'},be:{identity:'be'}};write('ke-hoach-v9.json',src);
  write('cast.js',"window.CAST={an:{name:'An',build:'normal',seed:21,shoes:'#282637',body:{color:'#416795',dark:'#202638'}},be:{name:'Bé',build:'normal',seed:62,shoes:'#433831',body:{color:'#b26448',dark:'#302722'}}}");
  write('canh.js',`import * as T from 'three';export async function build(api){const d=api.dep14,g=api.room('khu'),kinds=d.SAN;
   kinds.forEach((k,i)=>d.san(g,k,{w:3.6,d:8,pos:[i*3.6-3.6,0,0]}));const wall=new T.Mesh(new T.BoxGeometry(10,4,.1),new T.MeshStandardMaterial({color:'#dbb784'}));wall.position.set(-1,2,-1.6);wall.castShadow=wall.receiveShadow=true;g.add(wall);window.wall=wall;
   d.nang(g,{z:-1.55,cua:[{x:-.9,y:1.6,w:1,h:1.4}]});d.den(g,[.8,1.8,-1]);d.rem(g);d.la(g);d.hoi(g);d.xa(g,'pho');d.xa(g,'nui',{z:-14});for(const k of ['la','hoa','canh'])d.truoc(g,k,{pos:[1.6,.4,2]});d.chieu(g);d.co(g,{pos:[2,0,1]});d.bongLa(g);d.suong(g);d.tang(g,[[-2,1,.3]]);d.nuoc(g,{w:3,d:3,pos:[12,.001,5]});
   for(const [i,k] of ['dong','son-mai','go-cu','giay','su','thep'].entries()){const m=new T.Mesh(new T.BoxGeometry(.3,.3,.3),d.chat(k,{size:[.3,.3,.3]}));m.position.set(-1+i*.4,.15,1);m.castShadow=true;g.add(m)}d.dinh(g,[[0,.31,1]]);window.fixture=api}`);
  const lap=()=>execFileSync(process.execPath,['dong-co/lap-v9.mjs',dir],{cwd:root,windowsHide:true,encoding:'utf8',stdio:'pipe'});
  lap();const key=()=>Object.fromEntries(read('timeline-v9.json').shots.map(s=>[s.id,s.cacheKey])),k1=key();
  src.shots[2].dep.nen=.6;write('ke-hoach-v9.json',src);lap();const k2=key();assert.equal(k1.A,k2.A);assert.notEqual(k1.B,k2.B);assert.notEqual(k1.T,k2.T);
  write('video.html',html.replace('  api.dep14.gan();\n',''));assert.throws(lap);write('video.html',html);
  server=service();await new Promise(r=>server.listen(0,'127.0.0.1',r));browser=await moTrinhDuyet();
  const page=await browser.newPage(),errors=[];page.on('pageerror',e=>errors.push(e.message));page.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,500))});
  await page.goto('http://127.0.0.1:'+server.address().port+'/VIDEO/'+id+'/video.html');await page.waitForFunction(()=>document.title==='ready'||document.title.startsWith('error:'),{timeout:45000});assert.equal(await page.title(),'ready',errors.join('\n'));
  const edge=Object.fromEntries(read('timeline-v9.json').shots.map(s=>[s.id,[s.a,s.b-1]]));
  const r=await page.evaluate(edge=>{const c=document.createElement('canvas');c.width=135;c.height=240;const x=c.getContext('2d',{willReadFrequently:true}),px=f=>{renderAt(f/30);x.drawImage(fixture.canvas,0,0,135,240);return x.getImageData(0,0,135,240).data.slice()},diff=(a,b)=>{let s=0;for(let i=0;i<a.length;i++)if(i%4<3)s+=Math.abs(a[i]-b[i]);return s/(a.length*.75)};
   const T=edge.T,mid=Math.round((T[0]+T[1])/2),m=px(mid),a=px(40),b=px(edge.B[0]+20),again={mid:diff(m,px(mid)),a:diff(a,px(40)),b:diff(b,px(edge.B[0]+20))};
   const joins={AT:diff(px(edge.A[1]),px(T[0])),TB:diff(px(T[1]),px(edge.B[0]))};
   // Bóng của vai ở x=12: tắt đổ bóng thì hình phải đổi.
   const f=edge.B[0]+20,twin=fixture.actors.get('be').shadowTwin;twin.castShadow=false;const no=px(f);twin.castShadow=true;
   const key=fixture.rig.key,same=key.target.position.length();
   // Độ sáng môi trường của đồ vật theo giờ và nen của từng cảnh, tua kiểu gì cũng vậy. Tường mặc định 1, day .27, sunset .13 trong v9.js.
   const env=f=>{renderAt(f/30);return wall.material.envMapIntensity},sang={A:env(40),B:env(edge.B[0]+20),giua:env(mid),lai:env(40)};
   return {sang,again,joins,shadow:diff(b,no),same,wall:wall.castShadow,range:fixture.dep14.curtains[0].range}},edge);
  console.log(JSON.stringify(r));const out=path.join(root,'luu-tam/kiem-dep14');fs.mkdirSync(out,{recursive:true});
  for(const [n,f] of [['a',40],['giua',Math.round((edge.T[0]+edge.T[1])/2)],['b',edge.B[0]+20]]){await page.evaluate(t=>renderAt(t),f/30);await page.screenshot({path:path.join(out,n+'.png')})}
  assert.deepEqual(errors,[]);const gan=(a,b,n)=>assert(Math.abs(a-b)<1e-3,n+' '+a+' khác '+b);gan(r.sang.A,.85,'cảnh ngày');gan(r.sang.lai,.85,'tua lại cảnh ngày');gan(r.sang.B,.13/.27*.6,'cảnh chiều');assert(r.sang.giua<r.sang.A-.1&&r.sang.giua>r.sang.B+.1,'giữa cú trượt phải chuyển dần');for(const v of Object.values(r.again))assert.equal(v,0);for(const v of Object.values(r.joins))assert(v<1.5,'chỗ nối giật '+v);assert(r.shadow>.05,'vai ở xa mất bóng');assert.equal(r.same,0);assert.equal(r.wall,false);assert(r.range[0]<-5.9&&r.range[1]<4.1,'tấm che phải vừa tường');
  // Bước rà trước khi xuất: phim đúng thì qua, phim có đồ vật khoá sáng theo cảnh đầu thì bị chặn.
  const {previewMotion,sangGio}=await import('./motion14.mjs');assert.deepEqual(Object.entries(sangGio).map(([k,v])=>[k,+v.toFixed(3)]),[['dawn',.593],['day',1],['sunset',.481],['night',.241]]);
  const url='http://127.0.0.1:'+server.address().port+'/VIDEO/'+id+'/video.html',ra=async()=>{const p=read('timeline-v9.json');let loi='';await previewMotion(url,p,[[0,p.frames-1]],dir).catch(e=>{loi=e.message});return {loi,...read('.mrdee/context/motion.json')}};
  const tot=await ra();assert.deepEqual(tot.saiSang,[],tot.loi);assert.deepEqual(tot.shots.map(s=>s.gio),['day','day','sunset']);for(const s of tot.shots)assert(s.sang>0);
  write('canh.js',fs.readFileSync(file('canh.js'),'utf8').replace('const d=api.dep14','api.scene.environmentIntensity=NaN;const d=api.dep14'));lap();
  const hong=await ra();assert.match(hong.loi,/^Đồ vật sáng sai giờ của cảnh, chưa xuất khung nào · .*B \(sunset\) 0\.60 thay vì 0\.29/);console.log('  chặn đúng · '+hong.loi.slice(0,150));
  console.log('PASS · bóng theo máy, tua ngược, chỗ nối, đổi giờ, sáng đồ vật theo từng cảnh, chặn phim sáng sai giờ, mọi sàn và chất liệu');
 }catch(e){console.error(e.stderr?.toString()||e);process.exitCode=1}
 finally{if(browser)await browser.close();if(server){server.closeAllConnections();server.close()}const real=fs.realpathSync(dir);assert.equal(path.dirname(real),parent);assert.match(path.basename(real),/^dep14-test-/);fs.rmSync(real,{recursive:true,maxRetries:2})}
}
