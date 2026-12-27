// Geometry is expressed in head diameters. The belt follows the two sides of
// StickKit's bodyPath, but the trouser legs stay in pelvis space.
import {tone} from './tailor.js';
import {xuongTay} from './ong14.js';

const ink='#241d29',gold='#dfb36f';
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
const mix=(a,b,t)=>a+(b-a)*t;
function stroke(c,p,color,width){
 c.strokeStyle=color;c.lineWidth=width;c.stroke(p);
}
function paint(c,p,fill,edge=ink,width=.007){
 c.fillStyle=fill;c.fill(p);if(edge)stroke(c,p,edge,width);
}
function oval(c,x,y,a,b,fill,edge,w){
 const p=new Path2D();p.ellipse(x,y,a,b,0,0,Math.PI*2);paint(c,p,fill,edge,w);
}
function rect(c,x,y,w,h,r,fill,edge,width){
 const p=new Path2D();p.roundRect(x,y,w,h,r);paint(c,p,fill,edge,width);
}
function gradient(c,x1,y1,x2,y2,...colors){
 const g=c.createLinearGradient(x1,y1,x2,y2);
 colors.forEach((color,i)=>g.addColorStop(i/(colors.length-1),color));
 return g;
}
// Intersect the rotated cubic with the belt line. Including the outline
// avoids both a floating rectangular belt on thin bodies and gaps on bends.
export function waistFit(w,h,belly,bend){
 const tilt=.26*bend,depth=-.128;
 const boundary=(side,t)=>{
   const q=1-t;
   return [side*w*((.30+.05*belly)*q**3+3*q*t*((.52+.06*belly)*q+(.50+.04*belly)*t)),
     .12-h*(.82*q**3+3*(.55-.1*belly)*q*q*t)];
 };
 function edge(side,angle){
   const co=Math.cos(angle),si=Math.sin(angle);
   let a=0,b=1,x,y;
   for(let i=0;i<17;i++){
     [x,y]=boundary(side,(a+b)*.5);
     const t=(a+b)*.5;
     if(y*co+x*si<depth)a=t;else b=t;
   }
   return {x:x*co-y*si+side*.019,t:(a+b)*.5};
 }
 const left=edge(-1,bend-tilt),right=edge(1,bend-tilt);
 const radius=(right.x-left.x)*.5,center=(right.x+left.x)*.5;
 const scale=clamp((edge(1,0).x-.008)/.319,.68,1.62);
 // Cover the portion of the curved belly below the belt before painting
 // the two legs. At a deep bend it can project past the hip on either side.
 const under=(side,u)=>{
   const t=mix(side>0?right.t:left.t,1,u);
   const [x,y]=boundary(side,t),[px,py]=boundary(side,t-.0001);
   const norm=(.018+.013*Math.min(1,u*6))*side/Math.hypot(x-px,y-py);
   const a=x+(y-py)*norm,b=y-(x-px)*norm;
   return [a*Math.cos(bend)-b*Math.sin(bend),a*Math.sin(bend)+b*Math.cos(bend)];
 };
 const at=(t,v=0)=>{
   const x=center+t*(radius-.006*v);
   const y=depth+.032*(1-t*t)+v*.063;
   return [x*Math.cos(tilt)-y*Math.sin(tilt),x*Math.sin(tilt)+y*Math.cos(tilt)];
 };
 // The outside leg meets the projected edge of the hip. Blend the extra
 // fullness away before the hem instead of leaving a step at the pocket.
 const sides={};
 for(const s of [-1,1]){
   let x=.319*scale;
   for(let i=0;i<=24;i++){
     const [u,v]=under(s,i/24);
     x=Math.max(x,s*u-.92*Math.abs(v-.04)+.007);
   }
   sides[s]=x;
 }
 return {at,tilt,scale,under,sides};
}

export function hipPanel(c,fit,color){
 const p=new Path2D();
 p.moveTo(...fit.at(-1,.45));
 for(let i=1;i<=24;i++)p.lineTo(...fit.at(i/12-1,.45));
 for(let i=0;i<=24;i++)p.lineTo(...fit.under(1,i/24));
 for(let i=24;i>=0;i--)p.lineTo(...fit.under(-1,i/24));
 p.closePath();
 paint(c,p,gradient(c,...fit.at(-1),...fit.at(1),tone(color,-.26),color,tone(color,-.23)),ink,.012);
}

export function waistband(c,fit,k,color,back){
 const {at,tilt,scale}=fit;
 const elastic=['sport','jogger'].includes(k);
 const belt=!elastic&&!['pleat','skirt','sailor','linen','office'].includes(k);
 const base=belt?'#48312b':tone(color,-.16);
 const curve=(p,v,start,end)=>{
   for(let i=1;i<=24;i++)p.lineTo(...at(mix(start,end,i/24),v));
 };
 const row=(v,a=-1,b=1)=>{
   const p=new Path2D();p.moveTo(...at(a,v));curve(p,v,a,b);return p;
 };
 // Bridge both leg tops without rotating the hips along with the chest.
 const skirt=['skirt','pleat'].includes(k);
 const span=s=>s*(fit.sides[s]+(skirt?.025*scale:0));
 const sideX=span(1),left=span(-1);
 const join=new Path2D();
 join.moveTo(...at(-1,.43));curve(join,.43,-1,1);
 for(const sign of [1,-1]){
   const [x,y]=at(sign,.43);
   if(sign===1){
     join.bezierCurveTo(x-.005,y+.032,sideX,.014,sideX,.04);
     join.quadraticCurveTo(0,.091,left,.04);
   }else join.bezierCurveTo(left,.014,x+.005,y+.032,x,y);
 }
 join.closePath();
 paint(c,join,gradient(c,left,0,sideX,0,tone(color,-.22),color,tone(color,.07),tone(color,-.16)),null);
 for(const sign of [-1,1]){
   const p=new Path2D(),[x,y]=at(sign,.43);
   p.moveTo(x,y);p.bezierCurveTo(x-sign*.005,y+.032,span(sign),.014,span(sign),.04);
   stroke(c,p,ink,.013);
 }
 if(!back&&!skirt&&!elastic){
   const [cx,cy]=at(0,1),zip=new Path2D();
   zip.moveTo(cx,cy);zip.quadraticCurveTo(cx*.25,.048,0,.119);
   stroke(c,zip,tone(color,-.4),.005);
   const seam=new Path2D();
   seam.moveTo(cx+.043,cy);seam.quadraticCurveTo(cx*.25+.054,.107,0,.124);
   c.save();c.setLineDash([.009,.006]);stroke(c,seam,tone(color,-.48),.0035);c.restore();
 }
 const strap=row(.02);curve(strap,1,1,-1);strap.closePath();
 stroke(c,row(1.04,-.98,.98),'#1a0b2266',.016);
 paint(c,strap,gradient(c,...at(-1),...at(1),tone(base,-.58),tone(base,.11),base,tone(base,.18),tone(base,-.48)),ink,.008);
 stroke(c,row(.16,-.99,.99),tone(base,.43),.003);
 c.save();c.setLineDash([.009,.008]);stroke(c,row(.83,-.98,.98),tone(base,.57),.003);c.restore();
 for(const t of [-.92,-.64,.64,.92]){
   const p=new Path2D();p.moveTo(...at(t,0));p.lineTo(...at(t*.97,1.1));
   if(elastic){stroke(c,p,tone(base,-.32),.006);continue}
   if(!belt)continue;
   stroke(c,p,ink,.029);stroke(c,p,tone(color,-.18),.022);stroke(c,p,tone(color,.27),.004);
 }
 if(back)return;
 c.save();c.translate(...at(0,.54));c.rotate(tilt);
 if(elastic){
   for(const s of [-1,1]){
     oval(c,s*.025,0,.011,.011,ink,'#c7bfb2',.004);
     const tip=new Path2D();tip.moveTo(s*.025,0);tip.quadraticCurveTo(s*.026,.056,s*.055,.098+s*.012);
     stroke(c,tip,ink,.014);stroke(c,tip,'#ffedd5',.008);
   }
 }else if(belt){
   const brass=gradient(c,0,-.03,0,.03,'#fff1be','#b77d42',gold);
   rect(c,-.048,-.030,.096,.060,.009,brass,ink,.005);
   rect(c,-.037,-.020,.074,.040,.005,base,null);
   rect(c,-.041,-.004,.052,.008,.004,brass,null);
 }else if(k==='office'){
   oval(c,.016,0,.014,.014,tone(color,-.27),tone(color,.24),.003);
 }else if(k==='linen')oval(c,0,0,.016,.016,gold,ink,.004);
 c.restore();
}

// Trace back along the actual arm from the hand, including a planted hand
// on a prop. Local X points towards the fingers. The strap wraps along Y.
export function wristFrame(shoulder,hand,bend,side,back,by=0,spec){
 const dx=shoulder[0]-hand[0],dy=shoulder[1]-hand[1];
 const point=t=>[hand[0]+dx*t+2*bend*t*(1-t),hand[1]+dy*t+2*by*t*(1-t)];
 let u=0,walked=0,last=hand;
 for(let i=1;i<=16;i++){
   const p=point(i/32),d=Math.hypot(p[0]-last[0],p[1]-last[1]);
   if(walked+d>=.121){u=(i-1+(.121-walked)/d)/32;break}
   walked+=d;last=p;u=i/32;
 }
 let [x,y]=point(u),tx=-dx-2*bend*(1-2*u),ty=-dy-2*by*(1-2*u);
 if(spec?.dang14?.khuyuTay){
   const arm=xuongTay(spec,shoulder,[-dx,-dy],bend,by),q=arm.tai(Math.max(0,arm.L-.121));
   [x,y]=q.p;[tx,ty]=q.u;
 }
 const angle=Math.atan2(ty,tx),dist=Math.hypot(hand[0]-x,hand[1]-y);
 // A stick arm has no explicit pronation. Use a narrow edge at rest,
 // revealing more of the dial as the forearm turns across the body.
 const lift=clamp((1-Math.sin(angle))*.86,0,1);
 const across=clamp(-side*Math.cos(angle),0,1);
 const exposure=back?0:.21+.46*lift+.21*across;
 return {x,y,angle,exposure,size:clamp((dist-.044)/.063,.32,1),side};
}
function band(c,width,color){
 const p=new Path2D();
 p.roundRect(-width/2,-.038,width,.076,.009);
 const tint=gradient(c,0,-.038,0,.038,tone(color,-.43),tone(color,.2),color,tone(color,-.44));
 paint(c,p,tint,ink,.006);
}
function watch(c,k,{exposure,side}){
 const sport=k==='sport',metal=k==='gold',strap=sport?'#1f454b':metal?'#c19250':'#844632';
 const edge=sport?'#344553':metal?'#eeb464':'#c6cdd1';
 const rim=gradient(c,-.04,0,.04,0,tone(edge,-.45),tone(edge,.65),edge,tone(edge,-.48));
 band(c,.058,strap);
 for(const s of [-1,1]){
   const p=new Path2D();p.moveTo(s*.021,-.028);p.lineTo(s*.021,.031);
   c.save();if(!metal)c.setLineDash([.006,.005]);stroke(c,p,tone(strap,.56),.003);c.restore();
 }
 if(!exposure){
   rect(c,-.028,-.014,.056,.028,.004,rim,ink,.004);return;
 }
 // The watch case sits on the outside surface of the wrist, not on its axis.
 const y=-side*.034*(1-exposure*exposure);
 c.save();c.translate(0,y);
 const bezel=(y,color)=>{
   if(sport)rect(c,-.046,y-.044*exposure,.092,.088*exposure,.012,color,ink,.005);
   else oval(c,0,y,.049,.049*exposure,color,ink,.005);
 };
 const lip=-side*.012*(1-exposure);
 bezel(0,tone(edge,-.52));bezel(lip,rim);
 c.translate(0,lip);c.scale(1,exposure);
 if(sport){
   rect(c,-.037,-.035,.074,.070,.009,'#142732',ink,.003);
   stroke(c,new Path2D('M-.03 .004H-.017L-.008 -.016 .006 .017 .016 -.004H.029'),'#7ef3d5',.005);
 }else{
   oval(c,0,0,.039,.039,metal?'#163641':'#ffefcd',ink,.003);
   const hands=metal?'#f4daa3':ink;
   for(let i=0;i<12;i++){
     rect(c,-.0017,-.035,.0034,i%3?.003:.007,.001,hands,null);c.rotate(Math.PI/6);
   }
   stroke(c,new Path2D('M-.019 -.012L0 0 .023 -.019'),hands,.004);
   oval(c,0,0,.004,.004,gold,null);
 }
 c.restore();
}
function bracelet(c,k,side){
 if(k==='beads'||k==='pearl'){
   const pearl=k==='pearl';
   for(let i=-3;i<=3;i++){
     const angle=i*Math.PI/6,x=.007*Math.cos(angle),y=.039*Math.sin(angle);
     const r=.008+.005*Math.cos(angle);
     const color=pearl?'#fff0d9':i===0?'#e2ac5a':'#975335';
     oval(c,x,y,r,r,gradient(c,x-r,y-r,x+r,y+r,tone(color,.72),color,tone(color,-.52)),ink,.003);
   }
   return;
 }
 const color={jade:'#39b491',gold:'#e0aa52',thread:'#a33432',leather:'#67352a',silver:'#d1deed'}[k];
 if(k==='leather'){
   band(c,.041,color);rect(c,-.014,-.017,.028,.034,.004,gold,ink,.004);return;
 }
 for(const x of ['silver','gold','thread'].includes(k)?[-.012,.012]:[0]){
     const p=new Path2D();p.moveTo(x-.004,-.026);p.bezierCurveTo(x-.002,-.048,x+.012,-.039,x+.012,0);
     p.bezierCurveTo(x+.012,.039,x-.002,.048,x-.004,.026);
   const w=k==='thread'?.008:k==='jade'?.021:.013;
   stroke(c,p,ink,w+.006);stroke(c,p,color,w);
   c.save();c.translate(-.002,0);stroke(c,p,tone(color,.59),w*.24);c.restore();
 }
 if(k==='thread'){
   oval(c,0,side*.032,.010,.010,color,ink,.003);
   stroke(c,new Path2D('M0 .037l-.011 .021M0 .037l.013 .017'),color,.006);
 }
}
export function drawWrist(c,frame,k){
 const {x,y,angle,side,size}=frame;
 c.save();c.translate(x,y);c.rotate(angle);c.scale(size,size);
 if(side===-1)watch(c,k,frame);else bracelet(c,k,side);
 c.restore();
}
export function wristSwatch(slot,k){
 const canvas=document.createElement('canvas');canvas.width=256;canvas.height=204;
 const c=canvas.getContext('2d'),angle=-.32;
 c.translate(128,102);c.scale(1320,1320);
 c.save();c.rotate(angle);stroke(c,new Path2D('M-.14 0H.14'),ink,.058);c.restore();
 if(k&&k!=='original')drawWrist(c,{angle,x:0,y:0,size:1,side:slot==='watch'?-1:1,exposure:.79},k);
 return canvas;
}

// Pendant is constrained by the cord: its support lies on an ellipse with
// the two neck anchors as foci. It can settle towards gravity as the torso
// leans, without stretching the chain or depending on the previous frame.
export function drape(k,width,height,angle){
 const strand=k==='pearl'||k==='beads',tight=k==='choker';
 const a=clamp(width*.234,.128,.21),top=.123*height;
 const depth=height*(tight?.143:strand?.248:k==='chain'?.292:.338);
 const radius=Math.hypot(a,depth);
 const phi=clamp(angle*(tight?0:strand?.36:.59),-.78,.78);
 return {a,top,x:radius*Math.sin(phi),y:top+depth*Math.cos(phi),radius};
}
function pendant(c,k,color){
 const rim=gradient(c,-.048,-.03,.045,.03,tone(color,.71),color,tone(color,-.52));
 oval(c,0,.012,.01,.014,rim,ink,.003);c.translate(0,.064);
 if(k==='jade'){
   oval(c,0,0,.045,.048,gradient(c,-.032,-.043,.021,.041,'#8beaba','#36957e','#145d59'),ink,.004);
   oval(c,0,0,.019,.021,'#176657','#b1e5ce',.003);
   oval(c,-.02,-.026,.01,.004,'#f1ffda',null);
 }else if(k==='coin'){
   oval(c,0,0,.044,.044,rim,ink,.005);oval(c,0,0,.034,.034,'#f7c66d','#a85e32',.004);
   rect(c,-.009,-.009,.018,.018,.001,'#70412a',null);
 }else if(k==='star'){
   paint(c,new Path2D('M0 -.049L.015 -.014 .051 -.014 .022 .01 .031 .047 0 .027 -.031 .047 -.021 .01 -.05 -.014 -.014 -.014Z'),rim,ink,.004);
 }else{
   paint(c,new Path2D('M0 -.046L.037 -.007 0 .057 -.037 -.007Z'),rim,ink,.005);
   paint(c,new Path2D('M0 -.04L.018 -.006 0 .042Z'),'#f2fcff',null);
 }
}
export function drawNeck(c,k,w,h,angle){
 const {a,top,x,y}=drape(k,w,h,angle);
 const strand=k==='pearl'||k==='beads',choker=k==='choker';
 const color=k==='silver'||k==='star'?'#d2e1fb':gold;
 const cord=new Path2D(),points=[];
 cord.moveTo(-a,top);
 // Sample the two curves at equal lengths when placing pearls.
 let length=0;
 for(const sign of [-1,1]){
   const ax=a*sign,cx=mix(x,ax,strand||choker?.88:.32);
   if(sign<0)cord.quadraticCurveTo(cx,y,x,y);
   else cord.quadraticCurveTo(cx,y,ax,top);
   for(let i=sign<0?0:1;i<=24;i++){
     const t=sign<0?1-i/24:i/24,u=1-t;
     const px=u*u*x+2*u*t*cx+t*t*ax,py=y+(top-y)*t*t;
     const prev=points.at(-1);if(prev)length+=Math.hypot(px-prev.x,py-prev.y);
     points.push({x:px,y:py,length});
   }
 }
 c.save();c.translate(.003,.009);stroke(c,cord,'#190d2347',choker?.046:.016);c.restore();
 stroke(c,cord,ink,choker?.043:.014);stroke(c,cord,choker?'#563648':color,choker?.033:.008);
 if(choker){oval(c,0,y,.023,.023,color,ink,.004);oval(c,0,y,.012,.012,'#b93e29',null);return}
 if(strand||k==='chain'){
   const n=strand?22:32;
   let j=1;
   for(let i=1;i<n;i++){
     const d=i*length/n;
     while(points[j].length<d)j++;
     const l=points[j-1],r=points[j],u=(d-l.length)/(r.length-l.length);
     const px=mix(l.x,r.x,u),py=mix(l.y,r.y,u);
     const radius=strand?.017:.009;
     const tint=k==='pearl'?'#f8ecdf':k==='beads'&&i%4?'#8a4632':gold;
     oval(c,px,py,radius,radius,gradient(c,px-radius,py-radius,px+radius,py+radius,'#fff3d7',tint,tone(tint,-.48)),ink,.0028);
   }
 }else{
   c.save();c.translate(x,y);c.rotate(-angle);pendant(c,k,color);c.restore();
 }
}
