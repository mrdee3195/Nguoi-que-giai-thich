import {check,actions} from './catalog.js';
import {khopTay,datChan,haNguoi,tayDanh} from '../khop14.js';
import {beNgang,hongX,em} from '../ong14.js';
import {dongTac} from '../dong-tac14.js';
const cache=new Map();
export async function load(code){
 check({code});
 if(!cache.has(code))cache.set(code,(async()=>{
   const {default:src}=await import('./'+code+'.js');
   const bytes=Uint8Array.from(atob(src),c=>c.charCodeAt(0));
   const [ops,frames]=await new Response(new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip'))).json();
   if(frames.length!==(code.startsWith('T')?180:150))throw Error('Thiếu khung '+code);
   return {ops,frames};
 })().catch(e=>{cache.delete(code);throw e}));
 return cache.get(code);
}
// Bài đi, đẩy, ném, leo bậc: người quay ngang về phía việc đang làm.
const HUONG=new Set(['D03','D04','D07','D08','D09','D10','D11','D12','D13','D14','D20','D21','T01','T05','T06']);
function shape(p){
 if(typeof p==='string')return new Path2D(p);
 const path=new Path2D();path.ellipse(...p,0,0,Math.PI*2);return path;
}
function color(g,c){
 if(typeof c==='string')return '#'+c;
 const v=g.createLinearGradient(...c.slice(0,4));
 c.slice(4).forEach((col,i)=>v.addColorStop(i/(c.length-5),'#'+col));
 return v;
}
/** Lớp quần áo đọc tư thế từ st của vai. Động tác kho tính dáng riêng nên cho mượn dáng đó lúc vẽ rồi trả lại. */
export function muonDang(st,dang,ve){
 if(!st)return ve();
 const cu={pose:st.pose,anim:st.anim,foot:st.foot};
 Object.assign(st,dang);
 try{return ve()}finally{Object.assign(st,cu)}
}
function stick(g,spec,o,r,code,st){
 const z=r.z,D=78*z,x=r.hip[0];let y=r.hip[1]+89*z;
 const [gx,gy,,,,,,smile,rot,,,,blink]=r.eyes;
 const anim={...o.anim,gazeX:gx,gazeY:gy,blink:blink>.7,headRot:rot*Math.PI/180,
   headDx:(r.head[0]-x)/D,headDy:(r.head[1]-y)/D+2.7,bend:0,squash:1,jitter:0,stepX:0};
 const w0=spec.bodyW||window.StickKit.BUILD[spec.build||'normal'].w,X=spec.khop14&&HUONG.has(code)?['D09','D10'].includes(code)?1.5:1:0;
 if(spec.khop14){
   // Dáng gốc để đầu cao hơn vai khoảng 0,24 đường kính đầu, cổ bị chồi. Bài có đồ kề mặt thì hạ một nửa.
   anim.headDy+=['D15B','D18'].includes(code)?.12:.24;anim.headDx*=.8;
   if(X){
     anim.xoay=X;delete anim.stepX;
     // Người ngả từ hông chứ không chỉ trượt cái đầu.
     anim.bend=Math.atan2(anim.headDx,1.5);anim.headDx=0;
     // Đẩy, kéo thì hạ trọng tâm. Lấy đà ném, đỡ bóng thì chùng sâu gấp đôi bài gốc.
     const chung=(r.hip[1]-311)/78;
     y+=D*(['D20','D21'].includes(code)?.24*em(chung/.09):['D09','D10'].includes(code)?1.1*Math.max(0,chung):0);
   }
 }
 const w=w0*beNgang(X),hx=X?hongX(w,1):Math.min(.25*w,.2);
 const datChanTay=()=>{for(const [d,k] of [[-1,'L'],[1,'R']]){
   const [fx,fy]=r.feet[d],h=r.hands[d<0?0:1];
   anim['foot'+k]=(fx-x)/D-d*(hx+.02);
   anim['lift'+k]=(y-fy)/D-.004;
   anim['hand'+k]=[(h[0]-x)/D,(h[1]-y)/D,1];
 }
 // Đẩy: chân sau đạp xa ra. Kéo: chân trước chống xa ra. Giữ suốt bài nên bàn chân không trượt.
 if(X&&code==='D21')anim.footL-=.26;
 if(X&&code==='D20')anim.footR+=.24;
 };
 datChanTay();
 if(X){const ha=haNguoi(spec,{foot:2.7,anim});if(ha>0){y+=ha*D;datChanTay()}}
 // Đẩy, kéo thùng bằng cả hai tay.
 if(X&&['D20','D21'].includes(code)&&anim.handR)anim.handL=[anim.handR[0]-.02,anim.handR[1]+.2,1];
 // Đi, lên xuống bậc: tay đánh ngược chân, gập khuỷu, thay cho hai tay dang cứng của bài gốc.
 const danh=X&&['T01','T05','T06'].includes(code);
 if(danh){delete anim.handL;delete anim.handR}
 // Keep the collar under the head when the source leans or turns away.
 const neck=Math.hypot(anim.headDx,anim.headDy-.30);
 if(neck>.39&&!spec.khop14){
   g.save();g.strokeStyle='#231826';g.lineCap='round';g.lineWidth=D*.068;
   g.beginPath();g.moveTo(x,y-2.23*D);g.lineTo(...r.head);g.stroke();g.restore();
 }
 const pose={lean:0,bend:0,armL:[0,.5,-.11],armR:[0,.5,.11],legL:.03,legR:-.03};
 if(danh){pose.armL=tayDanh(anim.footL+hx,.85,1.35);pose.armR=tayDanh(anim.footR-hx,.85,1.35)}
 const expr=r.eyes[2]>16?'surprised':smile>.64?'happy':smile<-.6?'sad':o.expr;
 const khop=spec.khop14?khopTay(spec,{anim,pose,foot:2.7}):{anim,pose};
 muonDang(spec.khop14&&st,{...khop,foot:2.7},()=>window.StickKit.drawCharacter(g,{...spec,propBehind:spec.khop14&&st?spec.propBehind:null},{...o,x,y,D,...khop,foot:2.7,prop:null,noSpecProp:true,shadow:false,expr,back:code==='T01B'}));
 // Chỗ hai bàn tay thật sự được vẽ, để chấm nắm tay không rời khỏi cánh tay.
 return khop.tin&&['L','R'].map(k=>[x+khop.tin[k].tay[0]*D,y+khop.tin[k].tay[1]*D]);
}
export function drawAction(g,spec,o,asset,index,v,st){
 const [r,ids]=asset.frames[index];
 const scale=o.D/124;
 g.save();g.translate(o.x,o.y);g.scale(scale,scale);g.translate(-200,v.code==='T05'||v.code==='T06'?-434:-400);
 g.lineJoin=g.lineCap='round';
 const base=g.getTransform();
 let tay=r.hands;
 if(v.props!==false&&(v.code==='T05'||v.code==='T06')){
   g.save();
   if(v.code==='T06'){g.translate(350,0);g.scale(-1,1)}
   for(let i=0;i<3;i++){
     const x=125+50*i,y=414-20*i;
     g.fillStyle='#ab643e';g.fillRect(x,y,400-x,434-y);
     g.fillStyle='#733f2b';g.fillRect(x,y,400-x,6);
     g.fillStyle='#f4b262';g.fillRect(x-2,y-2,402-x,5);
   }
   g.restore();
 }
 for(const id of ids){
   const op=asset.ops[id], [k,p,c,w,stroke,a]=op;
   if(k==='+'){g.save();g.translate(p,c);g.rotate(w*Math.PI/180);g.scale(stroke,a);continue}
   if(k==='-'){g.restore();continue}
   if(k==='c'){g.save();g.clip(shape(p));continue}
   if(k==='r'){g.rotate(p*Math.PI/180);continue}
   if(k==='t'){g.translate(p,c);continue}
   if(k==='body'){
     g.save();g.setTransform(base);g.globalAlpha=1;tay=stick(g,spec,o,r,v.code,st)||r.hands;g.restore();
     continue;
   }
   if(k==='p'&&v.props===false)continue;
   g.globalAlpha=a;
   if(k==='h'){
     const [hx,hy]=spec.khop14?tay[Math.hypot(p[0]-r.hands[0][0],p[1]-r.hands[0][1])<=Math.hypot(p[0]-r.hands[1][0],p[1]-r.hands[1][1])?0:1]:p;
     g.fillStyle='#231826';g.beginPath();g.arc(hx,hy,4.1,0,7);g.fill();continue
   }
   // Đầu đã hạ xuống đúng cổ thì giọt mồ hôi hạ theo.
   const moHoi=spec.khop14&&c==='80e7f5';
   if(moHoi){g.save();g.translate(33,19)}
   const path=shape(p);
   if(c){g.fillStyle=color(g,c);g.fill(path)}
   if(w){g.lineWidth=w;g.strokeStyle=color(g,stroke);g.stroke(path)}
   if(moHoi)g.restore();
 }
 // Restate grips in front of solid props, except during free flight.
 if(v.props!==false && !['D09','D10','D15C'].includes(v.code)){
   g.setTransform(base);g.globalAlpha=1;g.fillStyle='#231826';
   for(const [x,y] of tay){g.beginPath();g.arc(x,y,4.1*r.z,0,7);g.fill()}
 }
 g.restore();
}
// Mã N: công thức đặt lên dáng đang có, nên giữ nguyên vóc dáng, quần áo, biểu cảm và khớp tay của vai.
export function dienN(api,{id,st},v,t){
 const q=dongTac(v.code,t,v),{mesh,spec}=api.actors.get(id),a=st.anim,dau=st.flip?-1:1;
 const c=api.camera.position,nx=c.x-st.x,nz=c.z-st.z,l=Math.hypot(nx,nz)||1,m=((q.dx||0)-(q.le||0))*.5*mesh.scale.x*dau;
 st.groundY??=st.y||0;if(q.nen)st.groundY+=q.nen*.5*mesh.scale.y;
 st.x+=nz/l*m;st.z-=nx/l*m;if(!q.le)st.y=(st.y||0)+(q.cao||0)*.5*mesh.scale.y;
 st.foot=(q.foot||2.68)*(st.foot||spec.foot||2.68)/2.68;
 for(const k of ['footL','footR','liftL','liftR'])a[k]=q[k]||0;
 a.bend=(a.bend||0)+(q.bend||0);a.headRot=(a.headRot||0)+(q.headRot||0);
 for(const k of ['huongL','huongR'])if(q[k])a[k]=q[k];
 if(q.expr)st.expr=q.expr;
 if(q.nhamMat)a.blink=true;
 if(q.xoay)a.xoay=q.xoay;
 delete a.handL;delete a.handR;
 st.pose={...st.pose,lean:(st.pose?.lean||0)+(q.lean||0),armL:q.arm.L,armR:q.arm.R};
 datChan(spec,{foot:st.foot,anim:a,pose:st.pose},q);
 st.dongTac14=v.code;st.bay14=!!q.bay;st.propKey=[st.propKey,v.code,+t.toFixed(4)];
 // Nằm ngang thì dời hình vẽ ngay trong tấm. Nhấc cả tấm lên sẽ cắt mất lưng ở mép dưới.
 if(q.le){st.khop14=true;st.draw14=(g,s,o)=>window.StickKit.drawCharacter(g,s,{...o,x:o.x+q.le*o.D,y:o.y-(q.cao||0)*o.D})}
}
export function installActions(api,studio){
 const prior=api.perform10,ready=new Map();
 async function prepare(state){
  const codes=new Set();
  for(const e of Object.values(state.shots||{}))for(const a of Object.values(e.actors||{})){
   if(a.action14)codes.add(check(a.action14).code);
  }
  await Promise.all([...codes].filter(c=>c[0]!=='N').map(async c=>ready.set(c,await load(c))));
 }
 api.perform10=ctx=>{
  prior?.(ctx);
  const {shot,id,st,u}=ctx;
  const v=shot.studio?.actors?.[id]?.action14;
  if(!v)return;
  // Bài bắt đầu từ dáng ngồi, dáng nằm: chưa tới mốc thì giữ sẵn dáng đó, không đứng rồi nhảy xuống.
  if(u<(v.start||0))return ['N05','N07','N09'].includes(v.code)?dienN(api,ctx,v,0):undefined;
  if(v.code[0]==='N')return dienN(api,ctx,v,(u-(v.start||0))*(v.speed??1));
  const asset=ready.get(v.code),n=asset.frames.length;
  const tick=Math.max(0,Math.floor((u-(v.start||0))*30*(v.speed??1)+1e-5));
  const f=v.loop?tick%n:Math.min(tick,n-1);
  st.propKey=[st.propKey,'action14',v,f];
  if(api.plan?.khop14===1)st.phong14=124/78;
  st.draw14=(g,spec,o)=>drawAction(g,spec,o,asset,f,v,st);
 };
 studio.actions14=actions;
 return prepare;
}
