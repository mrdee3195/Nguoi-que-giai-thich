// V10 performance is evaluated at absolute time. Jumps, cuts and resumed renders match.
const sin=Math.sin, tau=2*Math.PI;
const mix=(a,b,u)=>a+(b-a)*u;
function sample(keys,t,def){
 if(!keys?.length)return def;
 let i=keys.findIndex(x=>x[0]>t);
 if(i<1)return keys[i<0?keys.length-1:0].slice(1);
 const a=keys[i-1],b=keys[i],x=(t-a[0])/(b[0]-a[0]),u=x*x*(3-2*x);
 return a.slice(1).map((v,j)=>mix(v,b[1+j],u));
}
// Steady wind + gusts. Each flexible element responds as a damped low-pass filter.
export function wind10(t,flow=1){
 const response=(delay,drag)=>flow*[ [.37,.49],[1.5,.27],[2.54,.18],[4.87,.09] ].reduce((v,[w,a])=>
   v+a*sin(w*(t-delay)+.8*w-Math.atan(w*drag))/Math.hypot(1,w*drag),.33);
 return {hair:.092*response(.075,.09),beard:.098*response(.18,.18),
   hem:.071*response(.32,.27),cuff:.046*response(.14,.15),leaves:response(0,.05)};
}
export function play10(st,d,t,u,seed,flow){
 const a=st.anim,phase=t*tau/(3.7+.2*sin(seed))+seed,breath=sin(phase);
 const [x,y]=sample(d.gaze,u,[a.gazeX||0,a.gazeY||0]);
 const [lag]=sample(d.gaze,Math.max(0,u-.14),[x,y]);
 const [tilt,nod,lean]=sample(d.head,u,[0,0,0]);
 a.gazeX=x;a.gazeY=y;a.faceShift+=lag*.039;a.headRot+=tilt+.007*sin(phase+.6);
 a.headDx+=.018*lag;a.headDy+=nod-.011*breath;
 a.squash=1+.005*breath;a.bend=(a.bend||0)+lean+.005*sin(phase-.22);
 a.browLift+=sample(d.brow,u,[0])[0];
 a.blink ||= d.blinks?.some(v=>u>=v&&u<v+.115)??((t+seed)%4.1<.10);
 for(const [sec,expr,eyes,mouth] of d.mood||[])if(u>=sec){
   st.expr=expr;a.eyes=eyes||undefined;a.mouth=mouth||undefined;
 }
 st.pose={...st.pose};
 for(const side of ['L','R'])if(d['arm'+side])
   st.pose['arm'+side]=sample(d['arm'+side],u);
 if(d.clap){
   const [start,end,rate=3.6]=d.clap;
   const dt=t-start,beat=Math.sin(Math.PI*rate*dt)**2;
   for(const side of [-1,1]){
     const k=side>0?'R':'L',v=Math.max(0,Math.min(1,dt*7+1,(end-t)*7+1));
     const x=.046+.17*beat;
     a['hand'+k]=[side*x,-2.068+side*.017-.035*beat,v];
   }
 }
 return wind10(t,flow);
}
export const lenses10={
 // Offsets are expressed in metres relative to the point of interest.
 contemplate:[[.26,.14,1.94],[.09,.06,1.72],34],
 reveal:[[-.41,.2,3.3],[-.12,.08,3],34],
 orbit:[[.55,.12,2.55],[-.27,.10,2.62],32],
 withdraw:[[0,.03,2.32],[.12,.24,3.56],36],
 detail:[[.09,.06,1.24],[-.025,.025,1.11],29]
};
export function lens10(name,look){
 const [a,b,fov]=lenses10[name],add=x=>x.map((v,i)=>v+look[i]);
 return {eye:add(a),endEye:add(b),look,fov,angle:name};
}
export function check10(p,words){
 const cfg=p.v10;
 if(cfg?.version!==10)throw Error('Thiếu phiên bản V10');
 const fail=(x,msg)=>{if(!x)throw Error('V10 · '+msg)};
 const demo=!!cfg.excerpt;
 let speech=0,narr=0,count=0;
 const who=new Set();
 if(demo)fail(p.frames>=600&&p.frames<=750,'Bản thử cần 20–25 giây');
 for(const s of p.shots){
   for(const [id,v] of Object.entries(s.actors)){
     fail(!v.speech,'Dùng vai trên mốc lời V10 thay cho speech thủ công '+id);
     for(const [key,size] of Object.entries({head:4,gaze:3,brow:2,armL:4,armR:4})){
       const seq=v.act?.[key]||[];
       fail(seq.every((k,i)=>k.length===size&&k.every(Number.isFinite)&&k[0]>=0&&(!i||seq[i-1][0]<k[0])),key+' '+id);
     }
   }
 }
 for(const [i,w] of words.entries()){
   fail(w.w&&w.role&&Number.isFinite(w.s)&&w.s>=0&&w.e>w.s&&w.e<=p.frames/30+.001,'Mốc từ '+i);
   const prev=words[i-1];
   fail(!prev||w.s>=prev.e-.002,'Chồng giọng ở từ '+i);
   if(w.role==='narrator'){narr+=w.e-w.s;continue}
   fail(p.cast[w.role],'Vai thoại sai '+w.role);
   fail(p.shots.filter(s=>s.b>w.s*30+.001&&s.a<w.e*30-.001).every(s=>s.actors[w.role]&&!s.actors[w.role].back),'Thoại ngoài khung '+w.role);
   who.add(w.role);speech+=w.e-w.s;
   if(prev?.role!==w.role||prev.line!==w.line)count++;
 }
 if(words.length&&!p.demo&&p.frames/30-words.at(-1).e<.7)p.warnings.push('Cần nhịp thở cuối khoảng 0,7–1,5 giây');
 return {roles:[...who],lines:count,spokenSeconds:speech,narratedSeconds:narr};
}
