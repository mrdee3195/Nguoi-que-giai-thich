// Absolute-time acting, including scrubbing backward across the same beat.
import {smooth} from '../nhip-v9.js';
const limit=(v,m)=>Math.min(m,Math.max(-m,v));
const curve=(t,width)=>Math.exp(-((t/width)**2));
export function direction(plan,words){
 const cues=new Map();
 const parts=new Map();
 for(const w of words){
   if(!Number.isFinite(w.s)||!Number.isFinite(w.e))continue;
   const role=w.role||'narrator';
   if(!parts.has(role))parts.set(role,[]);
   parts.get(role).push(w);
 }
 const beats=[];
 for(const [role,track] of parts){
   for(let i=0;i<track.length;i++){
     const w=track[i],gap=(track[i+1]?.s??Infinity)-w.e;
     if(gap>.19||/[.!?…]$/.test(w.w??w.text??''))beats.push({role,t:w.e,gap});
   }
 }
 for(const s of plan.shots)cues.set(s.id,beats.filter(b=>b.t>s.a/30-.7&&b.t<s.b/30+.5));
 return ctx=>{
   const {id,st,shot,t,u,track={}}=ctx,a=st.anim;
   if(st.back||!a)return;
   const phase=Array.from(id).reduce((v,x)=>(v*31+x.charCodeAt(0))%109,0)*.13;
   const tail=shot.b/30-t,k=smooth(u/.23)*smooth(tail/.18);
   const held=a.handR?.[2]||a.handL?.[2];
   const breath=Math.sin(t*1.72+phase)-.16*Math.sin(t*3.44+phase*2);
   let end=0,inhale=0,listen=0;
   for(const b of cues.get(shot.id)||[]){
     const dt=t-b.t;
     if(b.role===id){
       end+=curve(dt-.08,.21);inhale+=curve(dt+.23,.15);
     }else if(b.role!=='narrator')listen+=curve(dt-.23,.24);
   }
   const accent=k*limit(.53*end-.25*inhale+.49*listen,1);
   const settle=k*(.015*breath+.053*accent);
   const delayed=Math.sin(t*1.72+phase-.47);
   const eye=track.gaze?.length?.04:.15;
   a.gazeX=limit((a.gazeX||0)+eye*k*(smooth((u-.43)/.085)-smooth((u-1.21)/.12))*Math.sin(phase+1),1);
   a.gazeY=limit((a.gazeY||0)+.22*accent,1);
   a.browLift=(a.browLift||0)+k*(.018*inhale+.012*listen-.009*end);
   a.headDy=(a.headDy||0)+settle;
   a.headRot=(a.headRot||0)+k*(.012*delayed+.029*accent);
   if(!track.blinks?.length&&!a.blink&&!ctx.speaking){
     const period=3.85+.29*Math.cos(phase);
     a.blink=k>.9&&(t+phase)%period<.105;
   }
   if(!held){
     a.bend=(a.bend||0)+k*(.007*delayed+.018*accent);
     a.squash=(a.squash||1)*(1+.004*breath*k);
   }
 };
}
