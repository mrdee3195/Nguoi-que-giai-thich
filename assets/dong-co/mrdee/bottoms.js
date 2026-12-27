// Tailored wide trousers in hip space. Sample by pose so seeking a film does
// not depend on previous frames. The seams follow the same surface as the cloth.
import {newBottoms,tone,trouserTone} from './tailor.js';
import {waistband} from './fit.js';
import {xuongChan,ong,muc,hongX,thuTu,dayChan} from './ong14.js';
const mix=(a,b,t)=>a+(b-a)*t;
function ease(x){
 const t=Math.min(1,Math.max(0,x));return t*t*(3-2*t);
}
function trace(at,points,close=false){
 const p=new Path2D();p.moveTo(...at(...points[0]));
 for(let i=1;i<points.length+(close?1:0);i++){
   const [u,v]=points[i-1],[x,y]=points[i%points.length];
   const n=Math.ceil(Math.max(1,Math.abs(x-u)*8,Math.abs(y-v)*24));
   for(let j=1;j<=n;j++)p.lineTo(...at(mix(u,x,j/n),mix(v,y,j/n)));
 }
 if(close)p.closePath();return p;
}
function line(c,p,color,w){
 c.strokeStyle=color;c.lineWidth=w;c.stroke(p);
}
function leg(c,at,cut,color,back,weave){
 const white=color==='#f7f7f7',pressed=cut.weave==='satin'&&!white,khaki=cut.weave==='twill';
 const tint=v=>tone(color,v*(v>0&&!white?.51:1));
 const boundary=trace(at,[[0,0],[1,0],[1,1],[0,1]],true);
 // Use a lengthwise fall of light. Reorient the gradient with the step.
 const g=c.createLinearGradient(...at(0,.51),...at(1,.51));
 for(const [q,t] of [[0,-.24],[.16,-.105],[.40,.045],[.51,pressed?.115:.072],[.55,pressed?-.07:.045],[.78,.01],[1,-.15]])
   g.addColorStop(q,tint(t));
 c.save();c.fillStyle=g;c.fill(boundary);c.clip(boundary);
 const seam=(a,b,col,w=.005)=>line(c,trace(at,[a,b]),col,w);
 const blend=c.createLinearGradient(0,.036,0,.21);
 blend.addColorStop(0,color);blend.addColorStop(1,color+'00');
 c.fillStyle=blend;c.fillRect(-1,.03,2,.21);
 if(!pressed){c.save();c.globalAlpha*=khaki?.45:.66;weave(c,khaki?'denim':'tee');c.restore()}
 // A pressed crease, a quiet side seam or fine twill. No decorative cuffs.
 if(pressed){
   const highlight=c.createLinearGradient(...at(.5,0),...at(.5,1));
   for(const [v,a] of [[0,'00'],[.18,'b2'],[.7,'80'],[1,'25']])highlight.addColorStop(v,tint(.255)+a);
   seam([.51,.02],[.51,.975],highlight,.007);
   if(!back){
     seam([.34,.012],[.32,.166],tint(-.36)+'9b',.007);
     seam([.36,.012],[.34,.166],tint(.29)+'74',.004);
   }
 }else{
   seam([.941,.128],[.94,.977],tint(-.24),.005);
   if(khaki)seam([.913,.128],[.912,.977],tint(.19)+'b0',.003);
 }
 if(back){
   seam([.225,.094],[.787,.093],tint(-.45),.015);
   seam([.225,.101],[.787,.10],tint(.23),.004);
 }else{
   seam([.647,.001],[.997,.146],tint(-.38),.011);
   seam([.638,.002],[.988,.147],tint(.21),.004);
 }
 seam([0,.975],[1,.975],tint(-.17),.004);
 c.restore();
 line(c,trace(at,[[0,.084],[0,1],[1,1],[1,0]]),white?'#353337':'#101014',.012);
}
export function drawBottom(c,key,fit,hex,back,pose,anim,foot,bot,w,weave,covered=false,theo=false){
 const cut=newBottoms[key],color=trouserTone(hex),hip=hongX(w,anim.xoay);
 c.lineJoin=c.lineCap='round';
 for(const sign of thuTu(anim.xoay)){
   if(anim.anChan?.includes(sign<0?'L':'R'))continue;
   const side=sign<0?'L':'R',knee=pose['leg'+side]??(-sign*.03);
   const step=anim['foot'+side]??(sign*(anim.stepX||0)),lift=anim['lift'+side]||0;
   const reach=Math.max(.22,foot-bot+.076-lift),len=reach-cut.ankle;
   const width=cut.width*Math.min(1.21,.65+.35*fit.scale)*dayChan(anim.xoay);
   // The stick can move a little inside a loose leg without pushing out its edge.
   const free=Math.min(.048,Math.abs(knee))*.9*Math.sign(knee);
   // Chân co, bước dài hay duỗi ngang: ống quần đi dọc theo đúng xương chân.
   const x=theo&&xuongChan(sign,hip,knee,step,lift,foot-bot+.12,anim['goi'+side]||0,anim['gap'+side]),w14=x?muc(x):0;
   const doc=(u,v)=>{
     const span=width-cut.flare*(1-v),k=ease(v/.3),q=ong(x,Math.max(.05,x.L-cut.ankle)*v,sign*(u-.5)*span*(1-.12*w14));
     return [mix(sign*mix(-.009,fit.sides[sign],u),q[0],k),Math.min(foot-bot+.11,mix(.036,q[1],k))];
   };
   const cu=(u,v)=>{
     const t=v*len/reach;
     const x=hip+sign*(-5*(knee-free)*t*(1-t)+t*t*(step+sign*.02));
     const span=width-cut.flare*(1-v);
     const out=mix(fit.sides[sign],x+span*.50,ease(v/.48));
     const inner=mix(-.009,x-span*.50,ease((v-.065)/.285));
     const hem=.006*Math.sin(u*Math.PI)+.021*sign*step*(u-.5);
     return [sign*mix(inner,out,u),.036+len*v+hem*v**4];
   };
   const at=w14?(u,v)=>{const a=cu(u,v),b=doc(u,v);return [mix(a[0],b[0],w14),mix(a[1],b[1],w14)]}:cu;
   leg(c,at,cut,color,back,weave);
 }
 if(covered)return;
 waistband(c,fit,'office',color,back);
 if(cut.group==='Nữ'&&color==='#f7f7f7'){
   const p=new Path2D();
   p.moveTo(...fit.at(-.99,.46));
   for(let i=1;i<=30;i++)p.lineTo(...fit.at(.99*(i/15-1),.46));
   line(c,p,'#a5a3a1',.043);line(c,p,'#f4f3ef',.035);
   for(const x of [-.72,-.48,.48,.72]){
     const loop=new Path2D();loop.moveTo(...fit.at(x,.01));loop.lineTo(...fit.at(x,.955));
     line(c,loop,'#afa9a1',.026);line(c,loop,'#faf9f6',.021);
   }
   if(!back){
     c.save();c.translate(...fit.at(0,.45));c.rotate(fit.tilt);
     const buckle=new Path2D('M-.044 -.023V.023H-.026C.003 .023 .003 -.023 -.026 -.023ZM.003 -.023V.023H.024C.054 .023 .054 -.023 .024 -.023Z');
     line(c,buckle,'#534e4b',.011);line(c,buckle,'#d3c8b8',.005);c.restore();
   }
 }
}
