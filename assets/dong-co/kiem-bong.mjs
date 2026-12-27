// Bóng của vai phải theo nét vẽ, không thành ô chữ nhật. Chạy: node dong-co/kiem-bong.mjs
import {moTrinhDuyet} from './trinh-duyet.mjs';
import fs from 'node:fs/promises';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import assert from 'node:assert/strict';
const root=fileURLToPath(new URL('../',import.meta.url));
const browser=await moTrinhDuyet(512,512);
try{
 const page=await browser.newPage(),errors=[];
 page.on('pageerror',e=>errors.push(String(e)));
 page.on('console',m=>{if(m.type()==='error')errors.push(m.text())});
 await page.setRequestInterception(true);
 page.on('request',async req=>{
  const u=new URL(req.url()),url=decodeURIComponent(u.pathname);
  if(u.hostname!=='localhost')return req.abort();
  if(url==='/')return req.respond({contentType:'text/html',body:'<link rel="icon" href="data:,"><script type="importmap">{"imports":{"three":"/dong-co/node_modules/three/build/three.module.js","three/addons/":"/dong-co/node_modules/three/examples/jsm/"}}</script>'});
  if(!url.startsWith('/dong-co/')||url.includes('..')||url.includes('\\'))return req.abort();
  try{await req.respond({body:await fs.readFile(path.join(root,url)),contentType:'application/javascript'})}
  catch(err){errors.push(err.message);await req.abort()}
 });
 await page.goto('http://localhost/');
 const r=await page.evaluate(async()=>{
  const E=await import('/dong-co/dong-co.js'),T=E.THREE;
  const renderer=new T.WebGLRenderer({preserveDrawingBuffer:true});renderer.setSize(512,512);
  renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap;
  const scene=new T.Scene(),cam=new T.OrthographicCamera(-4,4,4,-4,.1,20);
  cam.position.set(0,10,0);cam.up.set(0,0,-1);cam.lookAt(0,0,0);cam.layers.enableAll();
  const sun=new T.DirectionalLight('#fff',3);sun.position.set(3,4,3);sun.castShadow=true;sun.shadow.mapSize.set(2048,2048);
  Object.assign(sun.shadow.camera,{left:-5,right:5,top:5,bottom:-5,near:.1,far:20});scene.add(sun);
  const floor=new T.Mesh(new T.PlaneGeometry(8,8),new T.MeshLambertMaterial({color:'#fff'}));
  floor.rotation.x=-Math.PI/2;floor.receiveShadow=true;scene.add(floor);
  // Hình thử là khối đứng giữa tấm, rộng 200 rồi 100 điểm ảnh. Tấm rộng 884.
  let rong=200;window.StickKit={drawCharacter(g,o,s){g.fillStyle='#d68c65';g.fillRect(s.x-rong/2,s.y-900,rong,900)}};
  const vai=E.makeChar({},scene,{cardShade:false,contactShadow:false}),gl=renderer.getContext(),px=new Uint8Array(512*512*4);
  const dem=()=>{vai.mesh.visible=false;E.faceCamera(scene,cam);renderer.render(scene,cam);vai.mesh.visible=true;
   gl.readPixels(0,0,512,512,gl.RGBA,gl.UNSIGNED_BYTE,px);let n=0;for(let i=0;i<px.length;i+=4)if(px[i]<90)n++;return n};
  vai.draw({x:0,z:0,expr:'a'});const dau=dem();
  rong=100;vai.draw({x:0,z:0,expr:'b'});const veLai=dem();
  // Đổi hẳn ảnh của vai, không báo gì thêm cho tấm sinh bóng
  const c=document.createElement('canvas');c.width=884;c.height=1144;const g=c.getContext('2d');g.fillStyle='#000';g.fillRect(342,208,200,900);
  const cu=vai.mesh.material.map;vai.mesh.material.map=new T.CanvasTexture(c);const doiAnh=dem();
  vai.mesh.material.map=cu;const traLai=dem();
  vai.shadowTwin.castShadow=false;const tat=dem();renderer.dispose();
  return {dau,veLai,doiAnh,traLai,tat,tam:Math.round(512*512/64*1.7*2.2*4/Math.hypot(3,3))};
 });
 console.log(JSON.stringify(r));assert.deepEqual(errors,[]);
 const gan=(a,b,ten)=>assert(Math.abs(a-b)<b*.08,ten+' '+a+' khác '+b);
 assert.equal(r.tat,0);assert(r.dau>200,'vai mất bóng');
 gan(r.veLai*2,r.dau,'Bóng không theo nét vẽ lại (ô chữ nhật)');
 gan(r.doiAnh,r.dau,'Bóng không theo ảnh mới của vai');
 gan(r.traLai,r.veLai,'Bóng không về theo ảnh cũ');
 console.log('PASS · bóng đúng nét vai, theo nét vẽ lại và theo ảnh đổi giữa chừng');
}finally{await browser.close()}
