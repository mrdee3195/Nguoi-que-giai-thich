// Kiểm máy trượt V14. Chỉ thao tác trong tập thử do bài kiểm tạo.
// node dong-co/mrdee/test-truot14.mjs [--gpu]
import fs from 'node:fs'
import path from 'node:path'
import assert from 'node:assert/strict'
import {fileURLToPath} from 'node:url'
import {execFileSync} from 'node:child_process'
import {expand14,check14,slideAt,speed,direction,glide} from './truot14.js'
import {compileV9} from '../nhip-v9.js'
const root=fileURLToPath(new URL('../../',import.meta.url)),near=(a,b,e=1e-9)=>a.every((v,i)=>Math.abs(v-b[i])<e)
const vai=(pos,them={})=>({pos,...them})
const plan=()=>({version:9,series:'giai-thich',duration:10,v10:{version:10,format:'giai-thich'},v11:{version:11},
 cast:{an:{identity:'an'},be:{identity:'be'}},props:{},events:[],shots:[
 {id:'A',start:0,room:'khu',time:'day',purpose:'Góc trái',lamp:[-4,2,1],show:[],actors:{an:vai([-4,0,0],{xoay14:false,to:[-3.7,0,0],act:{gaze:[[0,0,0],[1,.5,.1]],blinks:[.5]}})},camera:{eye:[-4,1.4,4],endEye:[-3.8,1.4,3.6],look:[-4,1,0],endLook:[-3.8,1,0],fov:36}},
 {id:'T',start:3,truot:true},
 {id:'B',start:6.5,room:'khu',time:'night',purpose:'Góc phải',lamp:[4,2,1],show:[],actors:{be:vai([4,0,0],{xoay14:false,to:[4.2,0,0],act:{gaze:[[0,-.4,0],[1,.5,.1]]}})},camera:{eye:[4,1.4,3.6],look:[4,1,0],fov:40,hold:true}}]})
// Toán đường máy
assert.equal(glide(0),0);assert.equal(glide(1),1);assert(Math.abs(glide(.5)-.5)<1e-12)
let peak=0;for(let i=0;i<1000;i++)peak=Math.max(peak,(glide((i+1)/1000)-glide(i/1000))*1000);assert(peak<1.34)
const old={shots:[{id:'x'}]};assert.equal(expand14(old),old,'tập cũ không bị đụng')
const p=compileV9(expand14(plan())),[a,t,b]=p.shots
assert(near(slideAt(t,t.a).eye,a.camera.endEye)&&near(slideAt(t,t.b-1).eye,b.camera.eye)&&near(slideAt(t,t.b-1).look,b.camera.look))
assert.equal(slideAt(t,t.b-1).fov,40)
assert(near(t.actors.an.pos,[-3.7,0,0])&&!t.actors.an.to&&!t.actors.an.act.blinks)
assert.deepEqual(t.actors.an.act.gaze,[[0,.5,.1]]);assert.deepEqual(t.actors.be.act.gaze,[[0,-.4,0]])
assert.equal(t.time,'day');assert.equal(direction(t),'phải')
const steps=[];for(let f=t.a;f<t.b-1;f++)steps.push(slideAt(t,f+1).look[0]-slideAt(t,f).look[0])
assert(steps.every(x=>x>=0)&&steps[0]<Math.max(...steps)*.05,'vào ra êm, không lùi')
assert(speed(t).peak/speed(t).mean<2.2)
const bad=(f,re)=>{const q=plan();f(q.shots,q);assert.throws(()=>expand14(q),re)}
bad(s=>s[2].room='khac',/cùng phòng/);bad(s=>s[1].truot={viaa:1},/chỉ nhận/);bad(s=>s[2].truot=true,/./)
bad(s=>s[2].actors.an=vai([4.5,0,0]),/đứng hai chỗ/);bad(s=>s[1].camera={eye:[0,1,1],look:[0,0,0]},/bỏ camera/)
const warn=f=>{const q=plan();f(q.shots);const c=compileV9(expand14(q));check14(c,'x');return c}
assert.deepEqual(warn(()=>{}).warnings.filter(w=>w.startsWith('T ·')),[])
assert(warn(s=>{s[2].start=3.8}).warnings.some(w=>w.includes('trượt nhanh')))
assert(warn(s=>s[2].side=-1).warnings.some(w=>w.includes('ánh sáng sẽ nhảy')))
assert(warn(s=>s.push({id:'T2',start:7.5,truot:true},{...structuredClone(s[2]),id:'C',start:9.5,actors:{},camera:{eye:[8,1.4,3.6],look:[8,1,0]}})).warnings.some(w=>w.includes('trượt phải liền sau T')))
console.log('PASS · đường máy, vai, cảnh báo',speed(t))
if(process.argv.includes('--gpu')){
 const {service}=await import('./server.mjs'),{moTrinhDuyet}=await import('../trinh-duyet.mjs')
 const parent=fs.realpathSync(path.join(root,'VIDEO')),dir=fs.mkdtempSync(path.join(parent,'truot14-test-')),id=path.basename(dir)
 const out=path.join(root,'luu-tam','kiem-truot14');fs.mkdirSync(out,{recursive:true})
 const file=f=>path.join(dir,f),read=f=>JSON.parse(fs.readFileSync(file(f),'utf8')),write=(f,x)=>fs.writeFileSync(file(f),typeof x==='string'?x:JSON.stringify(x))
 let server,browser
 try{
  execFileSync('python',['-I','-X','utf8','dong-co/scripts/khoi_tao.py','video','.',id],{cwd:root,windowsHide:true})
  assert.match(fs.readFileSync(file('video.html'),'utf8'),/truot14\(api\);/)
  const q=plan(),src=read('ke-hoach-v9.json')
  q.shots.push({id:'D',start:8,sangDan:true,room:'khu',time:'night',purpose:'Trời sáng dần',lamp:[4,2,1],show:[],actors:{be:vai([4.2,0,0])},camera:{eye:[4,1.4,3.6],look:[4,1,0],fov:40,hold:true}},
   {id:'E',start:9.5,room:'khu',time:'sunset',purpose:'Chiều',lamp:[4,2,1],show:[],actors:{be:vai([4.2,0,0])},camera:{eye:[4,1.4,3.6],look:[4,1,0],fov:40,hold:true}})
  for(const k of ['duration','cast','props','events','shots'])src[k]=q[k]
  src.anchors={};src.gallops=[];src.ambience=[];src.rooms14={}
  write('ke-hoach-v9.json',src)
  write('cast.js',"window.CAST={an:{name:'An',build:'normal',seed:21,shoes:'#282637',body:{color:'#416795',dark:'#202638'}},be:{name:'Bé',build:'normal',seed:62,shoes:'#433831',body:{color:'#b26448',dark:'#302722'}}}")
  write('canh.js',`export async function build(api){
   const g=api.room('khu'),T=await import('three'),box=(p,x,y,z,w,h,d,c)=>{const m=new T.Mesh(new T.BoxGeometry(w,h,d),new T.MeshStandardMaterial({color:c}));m.position.set(x,y,z);m.receiveShadow=m.castShadow=true;p.add(m)}
   box(g,0,-.05,0,16,.1,10,'#846349')
   for(const [x,c] of [[-4,'#b8c2b1'],[4,'#d9b48c']])box(g,x,1.45,-1.64,4,3,.1,c)
   for(let i=0;i<5;i++)box(g,-1.6+i*.8,.6,-1.2,.2,1.2,.2,['#5d8a4a','#c0564a'][i%2])
   window.fixture=api
  }`)
  const lap=()=>execFileSync(process.execPath,['dong-co/lap-v9.mjs',dir],{cwd:root,windowsHide:true,encoding:'utf8',stdio:'pipe'})
  lap()
  const p1=read('timeline-v9.json'),key=Object.fromEntries(p1.shots.map(s=>[s.id,s.cacheKey]))
  for(const s of p1.shots)assert.equal(!!s.inputs11['../../dong-co/mrdee/truot14.js'],['T','D'].includes(s.id))
  // Đổi đèn cảnh sau thì cú trượt đổi khóa, cảnh trước giữ nguyên.
  src.shots[2].watts=3;write('ke-hoach-v9.json',src);lap()
  const p2=read('timeline-v9.json').shots;assert.notEqual(p2[1].cacheKey,key.T);assert.equal(p2[0].cacheKey,key.A)
  // Thiếu dòng gắn thì chặn.
  const html=fs.readFileSync(file('video.html'),'utf8');write('video.html',html.replace('  truot14(api);',''));assert.throws(lap);write('video.html',html);delete src.shots[2].watts;write('ke-hoach-v9.json',src);lap()
  server=service();await new Promise(r=>server.listen(0,'127.0.0.1',r));browser=await moTrinhDuyet()
  const page=await browser.newPage(),errors=[];page.on('pageerror',e=>errors.push(e.message))
  await page.goto('http://127.0.0.1:'+server.address().port+'/VIDEO/'+id+'/video.html')
  await page.waitForFunction(()=>document.title==='ready'||document.title.startsWith('error:'),{timeout:60000})
  assert.equal(await page.title(),'ready',errors.join('\n'))
  const shots=read('timeline-v9.json').shots,edge=Object.fromEntries(shots.map(s=>[s.id,[s.a,s.b-1]]))
  const r=await page.evaluate(edge=>{
   const c=document.createElement('canvas');c.width=90;c.height=160;const x=c.getContext('2d',{willReadFrequently:true})
   const px=f=>{renderAt(f/30);x.drawImage(fixture.canvas,0,0,90,160);return x.getImageData(0,0,90,160).data.slice()}
   const diff=(a,b)=>{let s=0;for(let i=0;i<a.length;i++)if(i%4<3)s+=Math.abs(a[i]-b[i]);return s/(a.length*.75)}
   const pair=(a,b)=>diff(px(a),px(b)),T=edge.T,mid=Math.round((T[0]+T[1])/2)
   const first=px(edge.A[1]-5),m=px(mid)
   const joins={AT:pair(edge.A[1],T[0]),TB:pair(T[1],edge.B[0]),DE:pair(edge.D[1],edge.E[0])}
   px(edge.E[0]);const back=diff(m,px(mid)),again=diff(first,px(edge.A[1]-5))
   const light=[];for(let f=T[0];f<=T[1];f+=3){renderAt(f/30);light.push(fixture.rig.key.intensity)}
   return {joins,back,again,light,whole:pair(edge.A[1],edge.B[0]),night:pair(edge.B[1],edge.E[0])}
  },edge)
  console.log(r.joins,'tua ngược',r.back,'cảnh thường sau khi trượt',r.again,'khác biệt hai đầu',r.whole,r.night)
  for(const [n,f] of [['0-truoc',edge.A[1]],['1-dau',edge.T[0]],['2-giua',Math.round((edge.T[0]+edge.T[1])/2)],['3-cuoi',edge.T[1]],['4-sang-dan',edge.D[0]+30]]){await page.evaluate(t=>renderAt(t),f/30);await page.screenshot({path:path.join(out,n+'.png')})}
  assert.deepEqual(errors,[])
  assert.equal(r.back,0);assert.equal(r.again,0)
  assert(r.light.every((v,i)=>!i||v<=r.light[i-1]+1e-9)&&r.light[0]>r.light.at(-1)*2,'ánh sáng xuống đều')
  for(const [k,v] of Object.entries(r.joins))assert(v<1.5,'chỗ nối '+k+' bị giật '+v)
  assert(r.whole>10&&r.night>5,'bài kiểm phải thấy khác biệt thật')
  console.log('PASS · hình thật, chỗ nối, đổi giờ, tua ngược')
 }catch(e){console.error(e.stderr?.toString()||e);process.exitCode=1}
 finally{
  if(browser)await browser.close()
  if(server){server.closeAllConnections();server.close()}
  const real=fs.realpathSync(dir);assert.equal(path.dirname(real),parent);assert.match(path.basename(real),/^truot14-test-/)
  fs.rmSync(real,{recursive:true,maxRetries:2})
 }
}
