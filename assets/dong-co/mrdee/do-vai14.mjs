// Đo lòi da: tô chân màu hồng, tay màu lục rồi dò dọc xương, trong vùng phải có vải mà thấy hai màu đó là lỗi. Đo cả bề dày ống.
//   node dong-co/mrdee/do-vai14.mjs [--anh tệp.png] [--cu]     mặc định đo cách vẽ dang14 của tập mới, --cu đo cách vẽ của tập cũ. --thu: cho tay áo lệch khuỷu để thử máy, phải báo lỗi
import http from 'node:http';import fs from 'node:fs';import path from 'node:path';import {moTrinhDuyet} from '../trinh-duyet.mjs';
const goc=path.resolve(import.meta.dirname,'../..'),anh=process.argv.indexOf('--anh')>0?path.resolve(process.argv[process.argv.indexOf('--anh')+1]):null;
const cu=process.argv.includes('--cu'),thu=process.argv.includes('--thu');
const HONG=[["y1), { w: limbW,","y1), { color: '#00ff00', w: limbW,"],["ink(ctx, leg, { w: chanW,","ink(ctx, leg, { color: '#ff00ff', w: chanW,"]];
const s=http.createServer((q,o)=>{const p=decodeURIComponent(new URL(q.url,'http://x').pathname);
  if(p==='/'){o.setHeader('content-type','text/html; charset=utf-8');return o.end('<meta charset=utf-8><body style="margin:0"><script src="/dong-co/character.js"></script>')}
  const f=path.join(goc,p);if(!f.startsWith(goc)||!fs.existsSync(f)){o.writeHead(404);return o.end()}
  let d=fs.readFileSync(f);if(p.endsWith('/character.js')&&!anh){d=d.toString();for(const [a,b] of HONG){if(!d.includes(a))throw Error('character.js đổi, sửa lại '+a);d=d.replaceAll(a,b)}}
  if(thu&&p.endsWith('/tailor-detail.js')||thu&&p.endsWith('/office.js'))d=d.toString().replaceAll('bend,by)','-bend,by)');
  o.setHeader('content-type',f.endsWith('js')?'text/javascript':'x/y');o.end(d)});
await new Promise(r=>s.listen(0,'127.0.0.1',r));const b=await moTrinhDuyet(1600,1700);
async function chay(vocs){
 const p=await b.newPage();p.on('pageerror',e=>{console.log('LỖI',e.message);process.exitCode=1});await p.goto('http://127.0.0.1:'+s.address().port+'/');
 const r=await p.evaluate(async ([veAnh,vocs,cu])=>{
  const {appearance}=await import('/dong-co/mrdee/library.js'),{dressDetailed}=await import('/dong-co/mrdee/tailor-detail.js'),{layers}=await import('/dong-co/mrdee/tailor.js');
  const {khopTay,khopChan,datChan,gapGoi,nguoi,DANG14}=await import('/dong-co/mrdee/khop14.js'),{dongTac,DAI_N}=await import('/dong-co/mrdee/dong-tac14.js'),{xuong,xuongGap,xuongTay,beNgang,hongX}=await import('/dong-co/mrdee/ong14.js'),{stepV9}=await import('/dong-co/nhip-v9.js');
  const D=100,W=560,H=460,X=280,Y=400,moi=()=>{const c=document.createElement('canvas');c.width=W;c.height=H;return c.getContext('2d',{willReadFrequently:true})};
  const dang=[];
  for(const m in DAI_N)if(m!=='N02')for(let i=0;i<=7;i++)dang.push([m+' '+(DAI_N[m]*i/7).toFixed(2),m,DAI_N[m]*i/7]);
  for(const [x,y] of [[.45,-1.75],[.15,-1.7],[.7,-2.05],[.95,-2.6],[1.3,-1.5],[-.1,-1.95],[.6,-1.45],[.3,-1.3]])dang.push(['với '+x+','+y,null,[x,y]]);
  // Người xoay ngang: tám nhịp bước, với lên mặt, ngồi trên yên.
  for(let i=0;i<8;i++)dang.push(['bước ngang '+i,'di',i*.07]);
  for(const [x,y] of [[.25,-2.35],[-.2,-2.4],[.75,-1.7]])dang.push(['ngang với '+x+','+y,'voi',[x,y]]);
  for(const [x,y] of [[.45,.85],[.75,.7],[.25,.55]])dang.push(['ngồi yên '+x+','+y,'yen',[x,y]]);
  const tao=(d,build,e)=>{const spec={build,seed:5,khop14:true,dang14:cu?undefined:DANG14,body:{color:'#dcd9cb',dark:'#828086'}},base={...spec};let foot=2.68,pose={},anim={shoes:'#3a3036'};
    if(['di','voi','yen'].includes(d[1])){
     anim.xoay=1;
     if(d[1]==='di'){Object.assign(anim,stepV9(d[2]));pose={armL:[.02-1.15*anim.footL,.67,0],armR:[.02-1.15*anim.footR,.67,0]}}
     else if(d[1]==='voi')anim.handL=[...d[2],1];
     else{Object.assign(anim,{footL:d[2][0],footR:d[2][0],liftL:d[2][1],liftR:d[2][1],anChan:'R',handL:[.7,-1.75,1],handR:[.8,-1.7,1]});anim.xoay=1.6;Object.assign(anim,gapGoi({build},{foot,anim},[1,-.35]))}
    }else if(d[1]){const q=dongTac(d[1],d[2]);foot=q.foot||2.68;pose={lean:q.lean||0,armL:q.arm.L,armR:q.arm.R};Object.assign(anim,{footL:q.footL||0,footR:q.footR||0,liftL:q.liftL||0,liftR:q.liftR||0,bend:q.bend||0,...(q.huongL?{huongL:q.huongL,huongR:q.huongR}:{})});if(q.xoay)anim.xoay=q.xoay;datChan({build},{foot,anim,pose},q)}
    else{anim.handR=[...d[2],1];anim.handL=[-d[2][0],d[2][1],1]}
    const k=khopTay(spec,{pose,anim,foot}),st={pose:k.pose,anim:k.anim,foot};e={...e,tailoring:'detail'};
    appearance({spec},base,e,st);dressDetailed(spec,base,e,st);return {spec,st}};
  const ve=(g,x,y,D,{spec,st})=>window.StickKit.drawCharacter(g,spec,{...st,x,y,D,shadow:false,expr:'neutral'});
  if(veAnh){
   const c=document.createElement('canvas');c.width=1600;c.height=1640;document.body.append(c);const g=c.getContext('2d');g.fillStyle='#e9e2d4';g.fillRect(0,0,1600,1640);
   const E=[{shirt:'shirtLong',pants:'officeDrapeM',pantsColor:'#7c8794',watch:'classic'},{shirt:'tee',pants:'denim'},{shirt:'tee',outer:'suitSlim',pants:'linen'},{shirt:'polo',outer:'jean',pants:'suit',pantsColor:'#6b7899'},{shirt:'shirtRoll',pants:'cargo'},{shirt:'poloLong',pants:'officeKhakiF',pantsColor:'#b99a6b'},{shirt:'tee',pants:'cuff'},{shirt:'collar',pants:'pleat'}];
   const ds=['N01 0.40','N01 0.60','N03 0.19','N03 0.58','N04 0.51','N04 0.69','N04 1.20','với 0.15,-1.7','với 0.7,-2.05'].map(n=>dang.find(d=>d[0]===n));
   E.forEach((e,r)=>ds.forEach((d,i)=>{const x=88+i*176,y=195+r*203;g.strokeStyle='#0003';g.beginPath();g.moveTo(x-85,y);g.lineTo(x+95,y);g.stroke();ve(g,x-(d[1]==='N04'?22:0),y,58,tao(d,'normal',e))}));return null}
  const loi=[];let so=0;
  const chanAo=(k)=>['shirtLong','poloLong'].includes(k)?['dai',.2]:k==='shirtRoll'?['ti',.56]:['cong',.13];
  const AO=['tee','collar','shirtLong','shirtRoll','shirtShort','poloShort','poloLong'],NGOAI=['blazer','jean','varsity','suitSlim','cityWomen'];
  const QUAN=Object.keys(layers.pants).filter(k=>!['original','pleat','skirt'].includes(k)),dai={short:.285,denim:.575,khaki:.51,suit:.658,cargo:.601,sport:.346,linen:.693,jogger:.73,cuff:.652,sailor:.532};
  const bo=[...QUAN.map(q=>({shirt:'tee',pants:q})),...AO.map(a=>({shirt:a,pants:'officeDrapeM'})),...NGOAI.map(a=>({shirt:'tee',outer:a,pants:'officeDrapeM'}))];
  for(const build of vocs)for(const e of bo)for(const d of dang){
   const t=tao(d,build,e),g=moi();ve(g,X,Y,D,t);const px=g.getImageData(0,0,W,H).data;so++;
   const lay=(x,y)=>{x=Math.round(x);y=Math.round(y);if(x<0||y<0||x>=W||y>=H)return null;const i=(y*W+x)*4;return [px[i],px[i+1],px[i+2],px[i+3]]};
   const {foot,vai,hong}=nguoi(t.spec,t.st.foot,t.st.anim.xoay),{pose,anim}=t.st,bot=-hong-.12,w={thin:.6,normal:.8,fat:1.2}[build]*beNgang(anim.xoay),hip=hongX(w,anim.xoay);
   const doXuong=(x,a,b,ten,ra,tranh)=>{let hong=0,n=0,mong=9;const cho=[];for(let s=a;s<=b;s+=.012){const q=x.tai(s);if(tranh?.some(p=>Math.hypot(p[0]-q.p[0],p[1]-q.p[1])<.09))continue;for(const l of [-.018,0,.018]){const [u,v]=ra(q.p[0]+q.n[0]*l,q.p[1]+q.n[1]*l),m=lay(X+u*D,Y+v*D);if(!m)continue;n++;if(ten[0]==='c'?m[0]-m[1]>90&&m[2]-m[1]>90:m[1]-m[0]>90&&m[1]-m[2]>90){hong++;cho.push(+(s/x.L).toFixed(2)+(l>0?'+':l<0?'-':'0'))}}
      let day=0;for(const dau of [-1,1])for(let l=0;l<.3;l+=.01){const [u,v]=ra(q.p[0]+q.n[0]*l*dau,q.p[1]+q.n[1]*l*dau),m=lay(X+u*D,Y+v*D);if(!m||m[3]<128)break;day+=.01}mong=Math.min(mong,day)}
     if(hong>1)loi.push([build,e.outer||e.shirt,e.pants,d[0],ten,'lòi '+Math.round(hong/n*100)+'% ở '+cho.slice(0,4)]);if(mong<.09)loi.push([build,e.outer||e.shirt,e.pants,d[0],ten,'ống mỏng '+mong.toFixed(2)])};
   const cs=Math.cos(pose.lean||0),sn=Math.sin(pose.lean||0),bend=(pose.bend||0)+(anim.bend||0),cb=Math.cos(bend),sb=Math.sin(bend);
   const raChan=(x,y)=>[x*cs-y*sn,x*sn+y*cs],raTay=(x,y)=>{y-=hong;const a=x*cb-y*sb,b=x*sb+y*cb+hong;return raChan(a,b)};
   for(const [s,k] of [[-1,'L'],[1,'R']]){
    if(anim.anChan?.includes(k))continue;
    const lb=pose['leg'+k]??-s*.03,y0=-foot+bot-0; // đáy thân
    const yb=hong+.12-.08,fx=s*(hip+.02)+(anim['foot'+k]??0),fy=-.004-(anim['lift'+k]||0),xc=anim['gap'+k]?xuongGap([s*hip,yb],[anim['gap'+k][0],anim['gap'+k][1]+hong],[fx,fy]):xuong([s*hip,yb],[s*hip-lb*2.5,(yb+fy)/2+(anim['goi'+k]||0)],[fx,fy]);
    const phu=dai[e.pants]?(dai[e.pants]-.092-.03)/(2.68-bot+.076)*xc.L:xc.L-.2; // chừa mắt cá và 0,08 sát gấu
    if(!e.outer&&e.shirt==='tee')doXuong(xc,.05,phu,'chân '+k,raChan);
    // Xoay ngang: tay bên gần vắt qua trước tay bên xa, cùng màu nên bỏ những chỗ hai tay đè nhau.
    let tranh;if(anim.xoay&&k==='R'){const A=vai(-1),l=pose.armL,x=xuongTay(t.spec,A,l,l[2],l[3]||0);tranh=Array.from({length:21},(_,i)=>x.tai(x.L*i/20).p)}
    const a=pose['arm'+k],S=vai(s),xt=xuongTay(t.spec,S,a,a[2],a[3]||0);
    const loai=['suitSlim','cityWomen'].includes(e.outer)?['dai',.2]:e.outer?['cong',.13]:chanAo(e.shirt);
    if(e.outer||e.pants==='officeDrapeM')if(e.outer||!['tee','collar'].includes(e.shirt))doXuong(xt,.02,loai[0]==='dai'?xt.L-loai[1]:loai[0]==='ti'?xt.L*loai[1]*.9:loai[1],'tay '+k,raTay,tranh);
   }}
  return {so,loi}},[!!anh,vocs,cu]);
 if(anh)fs.writeFileSync(anh,await (await p.$('canvas')).screenshot({type:'png'}));
 return r;
}
try{
 const ds=anh?[await chay([])]:await Promise.all((thu?['normal']:['thin','normal','fat']).map(v=>chay([v]))),r=anh?null:{so:ds.reduce((a,x)=>a+x.so,0),loi:ds.flatMap(x=>x.loi)};
 if(r){const dem={};for(const l of r.loi){const k=[l[1],l[2],l[4].split(' ')[0],l[5].split(' ')[0]].join(' · ');(dem[k]??=[]).push(l)}
  console.log('Đã đo',r.so,'dáng ·',r.loi.length,'chỗ lỗi');for(const [k,v] of Object.entries(dem).sort((a,b)=>b[1].length-a[1].length).slice(0,24))console.log(' ',v.length,'·',k,'·',v.slice(0,4).map(x=>x[0]+' '+x[3]+' '+x[4]+' '+x[5]).join(' | '));if(r.loi.length)process.exitCode=1}
}finally{await b.close();s.closeAllConnections();s.close()}
