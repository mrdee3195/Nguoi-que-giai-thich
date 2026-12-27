// Tấm hình thêm ngoài danh sách vai không được dính bóng khe của đồ vật phía sau. Chạy: node dong-co/kiem-trong-suot.mjs
import {moTrinhDuyet} from './trinh-duyet.mjs';
import fs from 'node:fs/promises';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import assert from 'node:assert/strict';
const root=fileURLToPath(new URL('../',import.meta.url));
const browser=await moTrinhDuyet(540,960);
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
  // Lớp bóng khe lấy hạt ngẫu nhiên lúc tạo. Cố định hạt để lần nào chạy cũng ra một số.
  let hat=7;Math.random=()=>(hat=hat*16807%2147483647)/2147483647;
  const E=await import('/dong-co/dong-co.js'),{actorNormals}=await import('/dong-co/v10.js'),T=E.THREE;
  const renderer=new T.WebGLRenderer({preserveDrawingBuffer:true});renderer.setSize(540,960);
  const scene=new T.Scene(),camera=new T.PerspectiveCamera(36,9/16,.05,20);camera.position.set(0,0,5);
  const post=E.makePost(renderer,scene,camera,{samples:0,ssao:true,aoScale:.5,ssaoSamples:16,ssaoRadius:.22,ssaoMin:.002,ssaoMax:.14,bloom:0,bloomThreshold:9});
  // Tường có gờ nổi sát nhau: chỗ nào hở lớp che thì vệt bóng khe hiện ra ngay
  const mat=new T.MeshBasicMaterial({color:'#aaa'});scene.add(new T.Mesh(new T.PlaneGeometry(8,8),mat));
  for(let i=-4;i<=4;i++){const m=new T.Mesh(new T.BoxGeometry(.1,8,.3),mat);m.position.set(i*.3,0,.15);scene.add(m)}
  // Tấm giấy: nửa giữa vẽ kín, viền ngoài trong suốt
  const c=document.createElement('canvas');c.width=c.height=256;const g=c.getContext('2d');g.fillStyle='#ccc';g.fillRect(64,64,128,128);
  const nhom=new T.Group(),tam=new T.Mesh(new T.PlaneGeometry(2,2),new T.MeshLambertMaterial({map:new T.CanvasTexture(c),alphaTest:.4,side:T.DoubleSide}));
  tam.position.z=1.2;scene.add(nhom,new T.AmbientLight('#fff',2));
  const dong=actorNormals({scene,actors:new Map()}),gl=renderer.getContext();
  // Độ chênh sáng tối trong ô vuông giữa khung, nằm gọn trong phần vẽ kín
  const chenh=()=>{dong();post.render();const n=120,px=new Uint8Array(n*n*4);gl.readPixels(210,420,n,n,gl.RGBA,gl.UNSIGNED_BYTE,px);let a=255,b=0;for(let i=0;i<px.length;i+=4){a=Math.min(a,px[i]);b=Math.max(b,px[i])}return b-a};
  const tuong=chenh();
  nhom.add(tam);const tamThem=chenh();
  // Bỏ qua lớp bóng khe theo ý người dựng thì tấm không được che, đây cũng là mức lỗi để so
  tam.userData.skipAO=true;const hoRa=chenh();tam.userData.skipAO=false;
  tam.material.opacity=.2;const moHan=chenh();tam.material.opacity=1;
  tam.rotation.y=Math.PI;const quayLung=chenh();tam.rotation.y=0;
  // Dời ảnh nửa vòng: ô giữa thành phần rỗng, phải thấy lại tường
  const map=tam.material.map;map.wrapS=T.RepeatWrapping;map.offset.x=.5;map.needsUpdate=true;const doiAnh=chenh();map.offset.x=0;
  nhom.visible=false;const anNhom=chenh();nhom.visible=true;
  // Thanh gỗ đứng sát mép ô đo như khung cửa: tấm nhận sáng có bóng khe ở mép, tấm tự sáng như trời thì không
  const thanh=new T.Mesh(new T.BoxGeometry(.1,8,.04),mat);thanh.position.set(.25,0,1.33);scene.add(thanh);const nhanSang=chenh();
  const giay=tam.material;tam.material=new T.MeshBasicMaterial({map,alphaTest:.4,side:T.DoubleSide});const tuSang=chenh();
  tam.material=giay;thanh.removeFromParent();
  tam.removeFromParent();const goRa=chenh();
  renderer.dispose();return {tuong,hoRa,tamThem,quayLung,moHan,doiAnh,anNhom,nhanSang,tuSang,goRa};
 });
 console.log(JSON.stringify(r));assert.deepEqual(errors,[]);
 assert(r.tuong>15&&r.hoRa>15,'cảnh thử không sinh bóng khe, phép kiểm vô nghĩa');
 assert(r.tamThem<=3,'Tấm thêm ngoài danh sách vai bị in bóng nền '+r.tamThem);
 assert(r.quayLung<=3,'Tấm quay lưng bị in bóng nền '+r.quayLung);
 assert(Math.abs(r.moHan-r.tuong)<=3,'Tấm đã mờ hẳn mà lớp che còn đó '+r.moHan);
 assert(Math.abs(r.doiAnh-r.tuong)<=3,'Lớp che không theo ảnh đã dời '+r.doiAnh);
 assert(Math.abs(r.anNhom-r.tuong)<=3,'Ẩn nhóm mà tấm che vẫn còn');
 assert(Math.abs(r.goRa-r.tuong)<=3,'Gỡ tấm khỏi cảnh mà tấm che vẫn còn');
 assert(r.nhanSang>3,'thanh gỗ không sinh bóng khe, phép kiểm tấm tự sáng vô nghĩa');
 assert(r.tuSang<=3,'Tấm tự sáng bị in bóng khe '+r.tuSang);
 console.log('PASS · tấm hình thêm tự được che, kể cả quay lưng và dời ảnh; ẩn hay gỡ thì lớp che mất theo');
}finally{await browser.close()}
