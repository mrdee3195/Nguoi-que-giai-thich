import {smooth,stepV9} from '../nhip-v9.js';
export const motions={
 explain:'Mở tay giải thích',pause:'Dừng suy ngẫm',refuse:'Lắc đầu',agree:'Gật nhẹ một lần',
 startle:'Giật mình rồi trấn tĩnh',sigh:'Thở dài',turn:'Quay nhìn',offer:'Đưa tay mời',
 chest:'Tay đặt trước ngực',indicate:'Chỉ xuống',walk:'Đi theo đường đã dựng',run:'Chạy theo đường đã dựng'
};
const ease=u=>smooth(Math.min(1,Math.max(0,u)));
export function gesture(a,key,t,ctx){
 if(!Object.hasOwn(motions,key))return;
 const s=ctx.shot,d=(s.b-s.a)/30,u=Math.max(0,t)/Math.min(d,2.8);
 const pulse=(start,attack,stop,release)=>ease((u-start)/attack)*(1-ease((u-stop)/release));
 const k=pulse(.04,.24,.61,.31);
 const lift=(x,y,w=k)=>{
   const side=['R','L'].find(id=>!a['hand'+id]?.[2]);
   if(side)a['hand'+side]=[(side==='R'?1:-1)*x,y,w];
 };
 switch(key){
 case 'explain':lift(.86+.07*Math.sin(u*8),-1.97-.1*k);a.headRot+=.065*k;break;
 case 'pause':a.gazeY+=.44*k;a.headDy+=.07*pulse(.13,.27,.67,.29);break;
 case 'refuse':a.headRot+=.1*Math.sin(u*15)*k;a.faceShift+=.065*Math.sin(u*15+.35)*k;break;
 case 'agree':a.headDy+=.105*pulse(.08,.12,.23,.22);a.gazeY+=.18*k;break;
 case 'startle':{const j=pulse(.02,.07,.17,.39);a.browLift+=.095*j;a.headDy-=.075*j;a.bend=(a.bend||0)-.065*j;break}
 case 'sigh':a.headDy+=.095*pulse(.22,.45,.68,.31)-.035*k;a.blink||=u>.29&&u<.38;break;
 case 'turn':a.gazeX=.84*pulse(.01,.065,.65,.15);a.headRot+=.12*k;a.faceShift+=.055*k;break;
 case 'offer':lift(.93,-1.78+.1*k);a.bend=(a.bend||0)+.07*k;break;
 case 'chest':lift(.065,-1.94);break;
 case 'indicate':lift(.85,-1.16);a.gazeY+=.48*k;break;
 case 'walk':case 'run':{
   const actor=s.actors[ctx.id];if(!actor.to)break;
   const dist=Math.hypot(...actor.to.map((x,i)=>x-actor.pos[i]))*ease(t/Math.max(.01,d-1/30));
   const run=key==='run',stride=run?.85:.54;
   const gait=stepV9(dist*(actor.to[0]<actor.pos[0]?-1:1)*(actor.flip?-1:1),stride);
   for(const side of ['L','R']){
     a['foot'+side]=gait['foot'+side];a['lift'+side]=gait['lift'+side]*(run?1.55:1);
   }
   a.bend=(a.bend||0)+(run?.11:.035)*ease(t*4)*ease((d-t)*4);break;
 }
 }
}
// Generate the real grip and release events for compileV9. No screen-space imitation of a pickup.
export function contactPair(s,{actor,prop,hand,rest,side='R',pickup,place,lead=10,release=7}){
 if(!s.actors[actor]||!s.show.includes(prop)||pickup-lead<s.a||pickup+lead>place-lead||
   place+release>=s.b||![pickup,place,lead,release].every(Number.isInteger)||
   ![hand,rest].every(v=>Array.isArray(v)&&v.length===3&&v.every(Number.isFinite)))throw Error('Kiểm tra mốc tiếp xúc');
 return [['pickup',pickup,hand],['place',place,rest]].map(([kind,f,to])=>({
   id:[s.id,prop,kind,f].join('-'),kind,at:f/30,actor,prop,side,to,lead,release
 }));
}
export const recipes={
 lesson:['Giải thích','slow','explain'],silence:['Khoảng lặng','linger','pause'],
 meeting:['Đối thoại','shoulder','listen'],impact:['Đón phản ứng','reaction','startle'],
 object:['Chi tiết vật','rack',null],travel:['Theo bước chân','track','walk'],
 place:['Mở bối cảnh','reveal',null],resolve:['Lắng lại','pull','sigh']
};
export function suggest(p,s,previous){
 const ids=Object.keys(s.actors),main=ids[0];
 const key=s.layer==='giai-thich'?'lesson':!main?'place':
   s.show.length&&/tay|đặt|điện thoại|cầm/i.test(s.purpose)?'object':
   s.actors[main]?.to?'travel':ids.length>1?'meeting':/sợ|giật|lo |bất ngờ/i.test(s.purpose)?'impact':'resolve';
 if(key!==previous)return key;
 return main?(key==='silence'?'resolve':'silence'):'place';
}
export function arrange(p,s,e,key){
 const [,preset,action]=recipes[key],ids=Object.keys(s.actors);
 const target=key==='object'?s.show[0]:key==='travel'?ids.find(id=>s.actors[id].to):ids[0];
 if((key==='object'||action)&&!target)throw Error('Thiếu nhân vật, vật hoặc đường đi phù hợp');
 if(key==='meeting'&&ids.length<2)throw Error('Đối thoại cần hai người');
 e.camera={preset,...(target?{target}:{}),...(key==='meeting'?{from:ids.find(id=>id!==target)}:{})};
 if(action){const actors=e.actors??={};(actors[target]??={}).action=action}
 return e;
}
