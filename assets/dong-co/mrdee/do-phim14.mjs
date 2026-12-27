// Ba máy kiểm dáng, vải và khung đen trên chính phim đang dựng. Tập có "dang14":1 thì bước rà trước khi xuất tự chạy.
//   node dong-co/mrdee/do-phim14.mjs VIDEO/<tập> [giây đầu] [giây cuối] [--den] [--thu]      thoát 1 khi có lỗi
// Chạm: bàn chân chìm hay hở sàn, mông không chạm chỗ ngồi. Vải: tay chân que lòi ngoài quần áo, gối bẻ ngược, chân bắt chéo, hai bàn tay khuất.
// --den: quét thêm khung có mảng đen. --thu: cố ý hạ người 6 cm và cởi áo quần để thử máy, phải báo lỗi.
// Đồ rời trên sàn (giày, bóng) có cạnh dài dưới 35 cm thì không tính là sàn. Vật lớn hơn mà không ai đứng lên thì đặt userData.boChan=true.
// Cảnh cố ý để màn hình đen thì ghi "den14":true ở cảnh đó. Vai cố ý giấu tay, mặc đồ hở chân thì ghi "boVai14":["tay","chan","ban"] ở vai trong cảnh.
import fs from 'node:fs';import path from 'node:path';import {pathToFileURL} from 'node:url';

const TO=[['ink(ctx, leg, { w: chanW,',"ink(ctx, leg, { color: window.__to?'#ff00ff':undefined, w: chanW,"],['y1), { w: limbW,',"y1), { color: window.__to?'#00ff00':undefined, w: limbW,"],['const [x, y] = hands[s]; ctx.fillStyle = INK;',"const [x, y] = hands[s]; ctx.fillStyle = window.__to?'#0000ff':INK;"]];
/** Trang này nạp character.js bản tô màu tay chân. Gọi trước page.goto. */
export async function toMau(page){
  let s=fs.readFileSync(new URL('../character.js',import.meta.url),'utf8');
  for(const [a,b] of TO){if(!s.includes(a))throw Error('character.js đổi, sửa lại do-phim14.mjs: '+a);s=s.replaceAll(a,b)}
  await page.setRequestInterception(true);
  page.on('request',q=>new URL(q.url()).pathname.endsWith('/dong-co/character.js')?q.respond({contentType:'text/javascript; charset=utf-8',body:s}):q.continue());
}
const gom=(ra,may)=>Object.entries(ra.loi).map(([k,v])=>{const [shot,id,loai]=k.split('|'),x=v.reduce((a,b)=>Math.abs(b[1])>Math.abs(a[1])?b:a);return {may,shot,id,loai,t:x[0],so:x[1],them:x[2]||'',tu:v[0][0],den:v.at(-1)[0],n:v.length}});
export const dongPhim=l=>`${l.shot} · ${l.id} · ${l.loai}${l.may==='chạm'?' '+l.so+' cm':''} lúc ${l.t.toFixed(2)}s (${l.tu.toFixed(2)}–${l.den.toFixed(2)}, ${l.n} lần)${l.them?' · '+l.them:''}`;
const moc=(shots,ranges,buoc)=>shots.flatMap(s=>{const ra=[],b=Math.max(1,Math.round(buoc*30));for(let f=s.a;f<s.b;f+=b)if(ranges.some(([x,y])=>f>=x&&f<=y))ra.push([f/30,s.id]);return ra});
async function tungPhan(page,ham,ds,thu,co=120){const loi={};let so=0;for(let i=0;i<ds.length;i+=co){const r=await page.evaluate(ham,ds.slice(i,i+co),thu);so+=r.so;for(const k in r.loi)(loi[k]??=[]).push(...r.loi[k])}return {so,loi}}

// Chỗ chỉ dính một mốc thì soi từng khung quanh đó. Kéo dài chưa tới một phần tư giây là thoáng qua: bước qua bậu cửa, đang hạ người. Chỉ nhắc, không chặn.
async function soiKy(page,ham,shots,loi,thu){
  const don=loi.filter(l=>l.n===1),ds=[];for(const l of don){const s=shots.find(x=>x.id===l.shot),f=Math.round(l.t*30);for(let k=-8;k<=8;k++)if(f+k>=s.a&&f+k<s.b)ds.push([(f+k)/30,s.id])}
  if(ds.length){const r=await tungPhan(page,ham,ds,thu);for(const l of don){const v=(r.loi[l.shot+'|'+l.id+'|'+l.loai]||[]).filter(q=>Math.abs(q[0]-l.t)<.3),s=shots.find(x=>x.id===l.shot);l.thoang=new Set(v.map(q=>q[0])).size<Math.min(8,(s.b-s.a)*.6)}}
  return loi;
}
// Tính tư thế bằng __soiKhop cho nhanh. Hàm này không vẽ nên không bật lại vai đã ẩn ở cảnh trước, phải bật sẵn; cảnh cố ý ẩn vai thì tự ẩn lại.
/** Chạm sàn, chạm chỗ ngồi: dò tia xuống mặt vật thật trong cảnh. */
export async function doCham(page,shots,ranges,{buoc=.25,thu=false}={}){
  const ham=async(ds,thu)=>{
    const {api,T,st:nhat}=window.__phim14,{nguoi}=await import('/dong-co/mrdee/khop14.js'),loi={},U=.5;let so=0;
    const vai=new Set();for(const q of api.actors.values())for(const m of [q.mesh,q.shadowTwin,q.blob])if(m)vai.add(m);
    const rc=new T.Raycaster(),xuong=new T.Vector3(0,-1,0),hop=new T.Box3(),z=new T.Vector3();
    // Đồ rời xét theo cả món: đôi giày gồm nhiều mảnh vẫn là một món nhỏ.
    const roi=o=>{for(let p=o;p&&p!==api.scene;p=p.parent)if(p.userData.boChan)return true;hop.setFromObject(o).getSize(z);return Math.max(z.x,z.y,z.z)<.35};
    // Mẫu 3D nặng: xếp sẵn tam giác vào ô 6 cm trên mặt bằng, dò một ô thay vì cả trăm nghìn mặt. Vật dời chỗ thì xếp lại.
    const soMat=o=>(o.geometry.index?.count??o.geometry.attributes.position.count)/3,luoi=window.__luoiDo??=new Map(),O=.06;
    const doLuoi=(o,x,z,tren,duoi)=>{const e=o.matrixWorld.elements;let L=luoi.get(o);
      if(!L||L.e.some((v,i)=>Math.abs(v-e[i])>1e-5)){const P=o.geometry.attributes.position,I=o.geometry.index,n=P.count,V=new Float32Array(n*3),v=new T.Vector3(),o2=new Map(),hai=[o.material].flat()[0].side===T.DoubleSide,lat=o.matrixWorld.determinant()<0?-1:1;
        for(let i=0;i<n;i++){v.fromBufferAttribute(P,i).applyMatrix4(o.matrixWorld);V[i*3]=v.x;V[i*3+1]=v.y;V[i*3+2]=v.z}
        const m=soMat(o);for(let i=0;i<m;i++){const [a,b,c]=[0,1,2].map(k=>3*(I?I.getX(i*3+k):i*3+k)),ny=((V[b+2]-V[a+2])*(V[c]-V[a])-(V[b]-V[a])*(V[c+2]-V[a+2]))*lat;if(!ny||ny<0&&!hai)continue;
          const x0=Math.floor(Math.min(V[a],V[b],V[c])/O),x1=Math.floor(Math.max(V[a],V[b],V[c])/O),z0=Math.floor(Math.min(V[a+2],V[b+2],V[c+2])/O),z1=Math.floor(Math.max(V[a+2],V[b+2],V[c+2])/O);
          for(let X=x0;X<=x1;X++)for(let Z=z0;Z<=z1;Z++){const k=X*65536+Z;let q=o2.get(k);if(!q)o2.set(k,q=[]);q.push(a,b,c)}}
        luoi.set(o,L={e:[...e],V,o2})}
      const q=L.o2.get(Math.floor(x/O)*65536+Math.floor(z/O)),V=L.V;let cao;if(!q)return;
      for(let i=0;i<q.length;i+=3){const a=q[i],b=q[i+1],c=q[i+2],d=(V[b+2]-V[c+2])*(V[a]-V[c])+(V[c]-V[b])*(V[a+2]-V[c+2]),u=((V[b+2]-V[c+2])*(x-V[c])+(V[c]-V[b])*(z-V[c+2]))/d,w=((V[c+2]-V[a+2])*(x-V[c])+(V[a]-V[c])*(z-V[c+2]))/d;
        if(u<-1e-6||w<-1e-6||u+w>1.000001)continue;const y=u*V[a+1]+w*V[b+1]+(1-u-w)*V[c+1];if(y<=tren&&y>=duoi&&!(y<=cao))cao=y}
      return cao};
    for(const [t,shot] of ds){
      for(const k in nhat)delete nhat[k];for(const q of api.actors.values())q.mesh.visible=true;window.__soiKhop(t);api.scene.updateMatrixWorld(true);
      const ai=Object.entries(nhat).filter(([id,s])=>s.visible!==false&&!s.draw14&&!s.nam14d&&!s.bay14&&api.actors.get(id).mesh.visible&&(api.actors.get(id).mesh.material.opacity??1)>.4);
      if(!ai.length)continue;
      const khoi=[];api.scene.traverseVisible(o=>{if(!o.isMesh||vai.has(o)||o.userData.skipAO||o.name?.startsWith('nam-tay'))return;const m=[o.material].flat()[0];if(m.transparent&&m.opacity<.9)return;khoi.push(o)});
      const bao=khoi.map(o=>{if(!o.geometry.boundingBox)o.geometry.computeBoundingBox();return [o,o.isInstancedMesh||o.isSkinnedMesh?null:o.geometry.boundingBox.clone().applyMatrix4(o.matrixWorld)]});
      // Mặt cao nhất dưới điểm (x,z), tính từ y+tren xuống y−duoi. Chỉ dò khối có hộp bao nằm đúng chỗ đó.
      const loc=new Map(),san=(x,y,z,tren,duoi=.6)=>{let cao=-1e9,vat;const len=y+tren,xuongToi=y-duoi;rc.set(new T.Vector3(x,len,z),xuong);rc.near=0;rc.far=tren+duoi;
        for(const [o,b] of bao){if(b&&(x<b.min.x-.001||x>b.max.x+.001||z<b.min.z-.001||z>b.max.z+.001||b.min.y>len||b.max.y<Math.max(cao,xuongToi)))continue;if(!loc.has(o))loc.set(o,roi(o));if(loc.get(o))continue;
          const h=b&&soMat(o)>(window.__doTia?1e9:4000)?doLuoi(o,x,z,len,xuongToi):rc.intersectObject(o,false)[0]?.point.y;if(h!==undefined&&h>cao){cao=h;vat=o}}
        if(vat){san.ten=vat.name||vat.parent?.name||'';return cao}};
      const them=(id,k,d)=>(loi[shot+'|'+id+'|'+k]??=[]).push([t,Math.round(d*100),san.ten]);
      for(const [id,s] of ai){
        so++;const q=api.actors.get(id),A=s.anim,co=Math.abs(q.mesh.scale.y),py=(s.y||0)-(thu?.06:0),n=api.camera.position.clone().sub(new T.Vector3(s.x,0,s.z));n.y=0;n.normalize();
        const mat=s.flip?-1:1,an=A.anChan||'',{hong,w}=nguoi(q.spec,s.foot,A.xoay),ho=[];
        for(const [e,k] of [[-1,'L'],[1,'R']]){if(an.includes(k))continue;
          const dx=mat*(e*.12*w+(A['foot'+k]||0))*U*co,c=s.ngoi14>.5?0:s.chan14?.[k],x=c?c[0]:s.x+n.z*dx,zz=c?c[2]??s.z:s.z-n.x*dx,y=py+(A['lift'+k]||0)*U*co,h=san(x,y,zz,s.ngoi14>.5?.4:.16);
          if(h===undefined)continue;if(h-y>.022)them(id,'chân chìm sàn',h-y);ho.push(y-h)}
        if(ho.length&&Math.min(...ho)>.06)them(id,'chân hở sàn',Math.min(...ho));
        // Ngồi: hông thấp hơn hẳn lúc đứng. Mặt ghế hay mặt bậc phải ở ngay dưới mông hoặc ngay sau tấm người.
        if(/^N(01|03|10|11)$|^thang$/.test(s.dongTac14||''))continue;
        const y=py-(hong+.06)*U*co,dung=((q.spec.foot||2.68)-(q.spec.bodyBot||StickKit.BUILD[q.spec.build||'normal'].bot))*U*co,s0=san(s.x,y,s.z,.02,1.2);
        if(s0!==undefined&&y-s0<.68*dung&&!(s.ngoi14<.98)){let gan=9;for(const [lx,lz] of [0,.06,.12,.2,.28].flatMap(l=>[[n.x*l,n.z*l],[0,l]])){const h=san(s.x-lx,y,s.z-lz,.12,.6);if(h!==undefined&&Math.abs(y-h)<Math.abs(gan))gan=y-h}if(Math.abs(gan)>.05)them(id,'mông không chạm chỗ ngồi',gan)}
      }
    }
    return {so,loi}};
  const r=await tungPhan(page,ham,moc(shots,ranges,buoc),thu);
  return {so:r.so,loi:await soiKy(page,ham,shots,gom(r,'chạm'),thu)};
}
/** Vải và dáng: vẽ lại từng vai đúng như trong khung với tay chân tô màu rồi đếm điểm màu lộ ra. Trang phải gọi toMau trước khi mở. */
export async function doVai(page,shots,ranges,{buoc=.2,thu=false}={}){
  const ham=(ds,thu)=>{
    const {api,st:nhat}=window.__phim14,loi={},D=100,W=520,H=440,X=260,Y=400,g=(window.__giayDo??=Object.assign(document.createElement('canvas'),{width:W,height:H})).getContext('2d',{willReadFrequently:true}),kep=x=>Math.min(1,Math.max(0,x));let so=0;
    for(const [t,shot] of ds){
      for(const k in nhat)delete nhat[k];for(const q of api.actors.values())q.mesh.visible=true;window.__soiKhop(t);const ca=api.plan.shots.find(s=>s.id===shot);
      for(const [id,st] of Object.entries(nhat)){
        const q=api.actors.get(id),s=q.spec;if(st.visible===false||st.draw14||!q.mesh.visible)continue;so++;
        const bo=ca?.actors?.[id]?.boVai14||[],A=st.anim||{},P=st.pose||{};let tay;const pb=s.propBehind;
        s.propBehind=(c,d,h,...z)=>{tay=h;return thu?undefined:pb?.(c,d,h,...z)};g.clearRect(0,0,W,H);window.__to=1;const ao=s.clothesOver,aoSau=s.clothesBackOver;if(thu)s.clothesOver=s.clothesBackOver=undefined;
        try{StickKit.drawCharacter(g,s,{expr:st.expr,pose:P,anim:A,foot:st.foot,back:st.back,x:X,y:Y,D,shadow:false})}finally{window.__to=0;s.propBehind=pb;s.clothesOver=ao;s.clothesBackOver=aoSau}
        const px=g.getImageData(0,0,W,H).data,xo=A.xoay||0,B=StickKit.BUILD[s.build||'normal'],bw=(s.bodyW||B.w)*(1-.1*kep(xo))*(1-.1*kep(xo-1)),hip=Math.min(bw*.25,.2)*(1-.5*kep(xo))*(1-.6*kep(xo-1)),f={},an=A.anChan||'';
        for(const [k,d] of [['L',-1],['R',1]])f[k]=[X+(d*(hip+.02)+(A['foot'+k]??d*(A.stepX||0)))*D,Y-(A['lift'+k]||0)*D];
        const bend=(P.bend||0)+(A.bend||0),lean=P.lean||0,piv=(-(st.foot||s.foot||2.68)+(s.bodyBot||B.bot)-.12)*D,quay=([x,y],a)=>[x*Math.cos(a)-y*Math.sin(a),x*Math.sin(a)+y*Math.cos(a)];
        const ra=p=>{const a=quay([p[0],p[1]-piv],bend),b=quay([a[0],a[1]+piv],lean);return [X+b[0],Y+b[1]]},h=tay?[-1,1].map(k=>ra(tay[k])):[],chanDat=['L','R'].filter(k=>!an.includes(k)).map(k=>{const p=quay([f[k][0]-X,f[k][1]-Y],lean);return [p[0]+X,p[1]+Y]});
        // Tay cộc, tay lỡ: phần tay trần tính từ gấu áo trở ra. toiTay do may14 ghi, tủ đồ chung ghi 0 thì bỏ qua phần tay.
        const toi=s.toiTay??0,hoTay=toi?Math.max(52,(1.03-toi*.76)*D):0,coChan=s.toiTay===undefined?32:21,xetChan=s.quanDai||s.toiTay!==undefined;let chan=0,taylo=0,ban=0,cho=''; // kiểu quần lửng, quần đùi trong tủ đồ chung hở chân là đúng
        for(let i=0;i<px.length;i+=4){if(px[i+3]<200)continue;const R=px[i],G=px[i+1],L=px[i+2];
          if(R-G>110&&L-G>110){const x=i/4%W,y=i/4/W|0;if(!chanDat.some(p=>Math.hypot(x-p[0],y-p[1])<coChan)){chan++;cho='chỗ '+((x-X)/D).toFixed(2)+','+((y-Y)/D).toFixed(2)}}
          else if(G-R>110&&G-L>110){if(toi){const x=i/4%W,y=i/4/W|0;if(!h.some(p=>Math.hypot(x-p[0],y-p[1])<hoTay))taylo++}}
          else if(L-R>110&&L-G>110)ban++}
        const them=(k,x='')=>(loi[shot+'|'+id+'|'+k]??=[]).push([t,0,x]);
        if(xetChan&&chan>14&&!bo.includes('chan'))them('chân lòi ngoài quần',cho);if(taylo>14&&!bo.includes('tay'))them('tay lòi ngoài áo');if(ban<8&&!bo.includes('ban')&&!st.back)them('cả hai bàn tay khuất');
        if(xo<.3){
          if(an.length<2&&f.L[0]>f.R[0]+2)them('chân bắt chéo khi đứng thẳng');
          if(!A.gapL&&!st.dongTac14&&an.length<2&&Math.max(Math.abs(P.legL??.03),Math.abs(P.legR??.03))>.16&&Math.max(A.liftL||0,A.liftR||0)<.05&&(st.foot||2.68)>2.4)them('gối xoè khi đứng');
        }else for(const k of ['L','R'])if(A['gap'+k]&&!an.includes(k)&&A['gap'+k][0]*D+X-(X+f[k][0])/2<-9)them('gối bẻ ngược');
      }
    }
    return {so,loi}};
  const r=await tungPhan(page,ham,moc(shots,ranges,buoc),thu);
  return {so:r.so,loi:await soiKy(page,ham,shots,gom(r,'vải'),thu)};
}
/** Khung có mảng đen do điểm ảnh hỏng lan qua bộ lọc sáng. */
export async function doDen(page,shots,ranges,{buoc=.1}={}){
  const r=await tungPhan(page,async ds=>{
    const x=(window.__giayDen??=Object.assign(document.createElement('canvas'),{width:54,height:96})).getContext('2d',{willReadFrequently:true}),loi={},{api}=window.__phim14;
    for(const [t,shot] of ds){await window.renderAt(t);x.drawImage(api.canvas,0,0,54,96);const d=x.getImageData(0,0,54,96).data;let s=0;for(let i=0;i<d.length;i+=4)if(d[i]+d[i+1]+d[i+2]<14)s++;if(s>500)(loi[shot+'|khung|mảng đen']??=[]).push([t,0,Math.round(s/51.84)+'% khung'])}
    return {so:ds.length,loi}},moc(shots.filter(s=>!s.den14),ranges,buoc),false,40);
  return {so:r.so,loi:gom(r,'đen')};
}
if(process.argv[1]&&import.meta.url===pathToFileURL(path.resolve(process.argv[1])).href)(async()=>{
  const {moTrinhDuyet}=await import('../trinh-duyet.mjs'),{service}=await import('./server.mjs');
  const ts=process.argv.slice(2),thu=ts.includes('--thu'),den=ts.includes('--den'),[dir0,a=0,b=1e6]=ts.filter(x=>!x.startsWith('--')).map((x,i)=>i?Number(x):x);
  const root=path.resolve(import.meta.dirname,'../..'),dir=path.resolve(dir0),server=service();await new Promise(r=>server.listen(0,'127.0.0.1',r));
  const may=[],t0=Date.now(),url='http://127.0.0.1:'+server.address().port+'/'+path.relative(root,dir).split(path.sep).map(encodeURIComponent).join('/')+'/video.html?quality=proxy';
  // Mỗi phần một trình duyệt: thẻ nằm sau bị hãm, có tập nạp ảnh không xong.
  const mo=async mau=>{const browser=await moTrinhDuyet(540,960);may.push(browser);const page=await browser.newPage();if(mau)await toMau(page);await page.goto(url);await page.waitForFunction(()=>document.title==='ready'||document.title.startsWith('error:'),{timeout:90000,polling:100});if(await page.title()!=='ready')throw Error(await page.title());return page};
  try{
    const p=JSON.parse(fs.readFileSync(path.join(dir,'timeline-v9.json'),'utf8'));if(p.khop14!==1)throw Error('Tập này chưa bật khop14');
    const lo=Math.round(a*30),hi=Math.min(p.frames-1,Math.round(b*30)),dai=(n,k)=>[[lo+Math.floor((hi+1-lo)*k/n),lo+Math.floor((hi+1-lo)*(k+1)/n)-1]];
    const viec=[...[0,1].map(k=>async()=>doVai(await mo(true),p.shots,dai(2,k),{thu})),async()=>doCham(await mo(),p.shots,[[lo,hi]],{thu}),...(den?[0,1].map(k=>async()=>doDen(await mo(),p.shots,dai(2,k))):[])];
    const kq=await Promise.all(viec.map(f=>f())),loi=kq.flatMap(r=>r.loi).sort((x,y)=>x.t-y.t);
    const nang=loi.filter(l=>!l.thoang),nhe=loi.filter(l=>l.thoang);
    console.log(nang.length?'LỖI DÁNG VÀ VẢI ('+nang.length+'):\n'+nang.map(dongPhim).join('\n'):'Dáng và vải sạch');if(nhe.length)console.log('Nhắc, chỉ thoáng qua dưới một phần tư giây:\n'+nhe.map(dongPhim).join('\n'));
    console.log('Đã đo',kq[0].so+kq[1].so,'lượt vải,',kq[2].so,'lượt chạm'+(den?', '+(kq[3].so+kq[4].so)+' khung đen':''),'trong',((Date.now()-t0)/1000).toFixed(1),'giây');if(nang.length)process.exitCode=1;
  }finally{await Promise.all(may.map(b=>b.close()));server.closeAllConnections();server.close()}
})().catch(e=>{console.error(e.message);process.exit(1)});
