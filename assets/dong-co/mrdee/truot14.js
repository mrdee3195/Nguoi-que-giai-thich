// Máy trượt V14 cho một không gian chung. Chỉ cảnh khai báo "truot" hoặc "sangDan" mới dùng.
// expand14/check14 chạy lúc lập timeline (Node). truot14 gắn vào trang dựng (trình duyệt).
// Mọi giá trị tính theo thời gian tuyệt đối, nên tua ngược hoặc xuất từng dải vẫn khớp.
import {stepV9,smooth} from '../nhip-v9.js';
const clamp=x=>Math.min(1,Math.max(0,x));
const mix=(a,b,k)=>a.map((v,i)=>v+(b[i]-v)*k);
const len=v=>Math.hypot(...v),sub=(a,b)=>a.map((v,i)=>v-b[i]);
const xyz=a=>Array.isArray(a)&&a.length===3&&a.every(Number.isFinite);
const need=(ok,msg)=>{if(!ok)throw Error('Máy trượt V14 · '+msg)};
export const LIGHT=['time','side','lamp','watts','atmosphere','haze','density','wind','rim','glow','bounce','dep'];
// Hai bên một cú trượt phải giống nhau ở các mục này, vì V10 không hoà được chúng.
const SAME=['side','atmosphere','haze','density','wind','rim','glow','bounce'];

// Vào ra êm, giữa cú giữ đều. Đỉnh bằng 1,33 lần trung bình.
const R=.25;
export function glide(u){
  const f=x=>x<R?x/2-R/(2*Math.PI)*Math.sin(Math.PI*x/R):x-R/2;
  u=clamp(u);return u<.5?f(u)/(1-R):1-f(1-u)/(1-R);
}
// via là điểm máy thật sự đi qua giữa đường.
const bend=(a,m,b,k)=>m?a.map((v,i)=>{const c=2*m[i]-(v+b[i])/2;return (1-k)*(1-k)*v+2*k*(1-k)*c+k*k*b[i]}):mix(a,b,k);
const width=(d,fov)=>2*d*Math.tan(fov*Math.PI/360)*9/16;
function raw(c,k){
  return {eye:bend(c.eye,c.via,c.endEye,k),look:bend(c.look,c.viaLook,c.endLook,k),fov:c.fov+(c.endFov-c.fov)*k};
}
const tables=new WeakMap(),N=300;
// Chia lại đường đi để hình trôi đều trên màn, dù máy đang gần hay xa.
function table(c){
  if(tables.has(c))return tables.get(c);
  const sum=[0];let a=raw(c,0);
  for(let i=1;i<=N;i++){
    const b=raw(c,i/N),da=len(sub(a.eye,a.look)),db=len(sub(b.eye,b.look)),w=width((da+db)/2,b.fov);
    sum.push(sum[i-1]+Math.hypot(len(sub(b.look,a.look))/w,.7*Math.log(width(db,b.fov)/width(da,a.fov)),len(sub(b.eye,a.eye))/(4.4*w)));
    a=b;
  }
  tables.set(c,sum);return sum;
}
export function pathAt(c,u){
  const s=table(c),g=glide(u)*s[N];
  if(!s[N])return raw(c,0);
  let lo=0,hi=N;
  while(hi-lo>1){const m=lo+hi>>1;if(s[m]<=g)lo=m;else hi=m}
  return raw(c,u>=1?1:(lo+(g-s[lo])/(s[hi]-s[lo]||1))/N);
}
export const slideAt=(s,f)=>pathAt(s.camera,(f-s.a)/Math.max(1,s.b-1-s.a));
const basis=v=>{
  const n=sub(v.look,v.eye),d=len(n),z=n.map(x=>x/d),h=Math.hypot(z[0],z[2])||1e-6,r=[-z[2]/h,0,z[0]/h];
  return {d,r,u:[r[1]*z[2]-r[2]*z[1],r[2]*z[0]-r[0]*z[2],r[0]*z[1]-r[1]*z[0]]};
};
const dot=(a,b)=>a.reduce((n,x,i)=>n+x*b[i],0);
// Tốc độ trôi, tính bằng số khung hình lướt qua mỗi giây: ngang theo bề ngang, dọc theo chiều cao.
export function speed(s){
  let sum=0,peak=0;const n=Math.max(1,s.b-1-s.a);
  for(let f=s.a;f<s.b-1;f++){
    const a=slideAt(s,f),b=slideAt(s,f+1),{r,u,d}=basis(a),m=sub(b.look,a.look),w=width(d,a.fov),v=Math.hypot(dot(m,r)/w,dot(m,u)/w*9/16)*30;
    sum+=v;peak=Math.max(peak,v);
  }
  return {mean:sum/n,peak};
}
export function direction(s){
  const c=s.camera,{r,u,d}=basis(c),m=sub(c.endLook,c.look),x=dot(m,r),y=dot(m,u);
  if(Math.hypot(x,y)<.35){const q=len(sub(c.endEye,c.endLook))/d;return q<.9?'tiến':q>1.1?'lùi':'giữ'}
  const h=x>0?'phải':'trái',v=y>0?'lên':'xuống';
  return Math.abs(y)<.4*Math.abs(x)?h:Math.abs(x)<.4*Math.abs(y)?v:v+' '+h;
}

// Diễn xuất đứng yên ở mép nối, để vai không bật dáng khi máy rời hoặc tới.
function still(a,end){
  const v=structuredClone(a);
  if(end&&v.to)v.pos=v.to;
  delete v.to;
  if(v.act)for(const [k,seq] of Object.entries(v.act)){
    if(Array.isArray(seq)&&seq.length&&seq.every(Array.isArray))v.act[k]=[[0,...(end?seq.at(-1):seq[0]).slice(1)]];
    else if(k==='clap'||k==='blinks')delete v.act[k];
  }
  return v;
}
export function expand14(plan){
  if(!plan.shots?.some(s=>s.truot||s.sangDan))return plan;
  const p=structuredClone(plan),shots=p.shots;
  need(p.v11,'cần tập V11 trở lên');
  shots.forEach((s,i)=>{
    const a=shots[i-1],b=shots[i+1];
    if(s.sangDan){
      need(s.sangDan===true&&!s.truot,s.id+' · sangDan chỉ nhận true ở cảnh giữ máy');
      need(b&&!b.truot&&b.room===s.room||b?.truot,s.id+' · sangDan cần cảnh sau cùng phòng');
    }
    if(!s.truot)return;
    const t=s.truot===true?{}:s.truot;
    need(typeof t==='object'&&Object.keys(t).every(k=>['via','viaLook'].includes(k))&&(!t.via||xyz(t.via))&&(!t.viaLook||xyz(t.viaLook)),s.id+' · truot chỉ nhận via, viaLook gồm ba số');
    need(!s.camera&&!s.fast,s.id+' · bỏ camera và fast, máy lấy từ hai cảnh kề');
    need(a?.camera&&b?.camera&&!a.truot&&!b.truot,s.id+' · cần một cảnh giữ máy ở mỗi bên');
    need(a.room===b.room,s.id+' · hai cảnh kề phải cùng phòng');
    const from=a.camera,to=b.camera,eye=from.endEye||from.eye,look=from.endLook||from.look;
    let via=t.via;
    if(!via){
      const back=mix(...[[eye,look],[to.eye,to.look]].map(([e,l])=>{const d=sub(e,l),n=len(d);return d.map(x=>x/n)}),.5);
      via=mix(eye,to.eye,.5).map((x,j)=>x+back[j]*1.1*len(sub(to.look,look)));
    }
    s.camera={eye:[...eye],look:[...look],endEye:[...to.eye],endLook:[...to.look],via,...(t.viaLook?{viaLook:t.viaLook}:{}),
      fov:from.fov??36,endFov:to.fov??36,angle:'truot-'+s.id};
    s.truot=true;s.room=a.room;s.purpose??='Trượt sang '+b.purpose;
    if(b.layer)s.layer??=b.layer;
    // sangDan ở cảnh trước đã đưa trời tới ánh sáng của cú trượt này.
    for(const k of LIGHT){
      const src=a.sangDan?b:a;
      if(src[k]!==undefined)s[k]??=structuredClone(src[k]);
    }
    const auto={};
    for(const [id,v] of Object.entries(a.actors||{}))auto[id]=still(v,true);
    for(const [id,v] of Object.entries(b.actors||{})){
      const next=still(v,false);
      need(!auto[id]||len(sub(auto[id].pos,next.pos))<.01||s.actors?.[id],s.id+' · vai '+id+' đứng hai chỗ, hãy khai riêng trong actors');
      auto[id]??=next;
    }
    s.actors={...auto,...s.actors};
    s.show=[...new Set([...(a.show||[]),...(b.show||[]),...(s.show||[])])];
  });
  return p;
}
// Gọi sau compile11. Gắn dấu vân tay và nhắc những chỗ dễ gãy.
export function check14(p,sha){
  const active=p.shots.filter(s=>s.truot||s.sangDan),slides=p.shots.filter(s=>s.truot);
  let last;
  for(const s of active){
    const i=p.shots.indexOf(s),a=p.shots[i-1],b=p.shots[i+1];
    (s.inputs11??={})['../../dong-co/mrdee/truot14.js']=sha;
    // Đổi ánh sáng hoặc bản chỉnh ở cảnh sau thì cú này cũng phải dựng lại.
    s.next14={light:Object.fromEntries(LIGHT.map(k=>[k,b[k]??null])),studio:b.studio??null};
    for(const q of [s.truot&&a,b].filter(Boolean)){
      const bad=SAME.filter(k=>JSON.stringify(q[k]??null)!==JSON.stringify(s[k]??null));
      if(bad.length)p.warnings.push(s.id+' · ánh sáng sẽ nhảy ở chỗ nối '+q.id+' vì khác '+bad.join(', '));
      if(s.truot&&Object.keys(q.studio?.camera||{}).length)p.warnings.push(s.id+' · '+q.id+' có chỉnh máy trong Studio, chỗ nối sẽ giật');
      if(s.truot)for(const [id,e] of Object.entries(q.studio?.actors||{}))
        if(JSON.stringify(e)!==JSON.stringify(s.studio?.actors?.[id]??{}))p.warnings.push(s.id+' · vai '+id+' khác trang phục hoặc động tác Studio với '+q.id);
    }
    if(!s.truot)continue;
    const v=speed(s),h=direction(s);
    s.slide14={huong:h,mean:+v.mean.toFixed(2),peak:+v.peak.toFixed(2)};
    if(v.mean>1.1||v.peak>1.7)p.warnings.push(`${s.id} · máy trượt nhanh, trung bình ${v.mean.toFixed(2)} và đỉnh ${v.peak.toFixed(2)} khung hình mỗi giây. Kéo dài cú hoặc lùi via xa hơn`);
    if(last?.h===h)p.warnings.push(s.id+' · trượt '+h+' liền sau '+last.id+', nên đổi hướng');
    last={id:s.id,h};
  }
  return slides.length;
}

// --- Trình duyệt ---
export function truot14(api){
  const p=api.plan;
  if(!p.shots.some(s=>s.truot||s.sangDan))return;
  const inner=api.pose,goals=new WeakMap();
  let base=null,list=null,grade=null,night=null;
  let clock=0;
  // Vai bước dở ở mép nối thì khép chân, hoặc mở bước, trong 8 khung thay vì bật dáng.
  function legs(id,st){
    const i=p.shots.findIndex(s=>s.a<=Math.floor(clock+1e-6)&&Math.floor(clock+1e-6)<s.b),s=p.shots[i];
    if(!s?.truot||s.actors[id]?.to)return;
    for(const [q,left,end] of [[p.shots[i-1],clock-s.a+1,true],[p.shots[i+1],s.b-clock,false]]){
      const a=q.actors[id],k=1-smooth(left/8);
      if(!a?.to||k<=0||st.anim.footL)continue;
      const e=api.camera.matrixWorld.elements,d=end?dot(sub(a.to,a.pos),[e[0],e[1],e[2]])*(a.flip?-1:1):0,g=stepV9(d);
      for(const n of ['footL','footR','liftL','liftR'])st.anim[n]=g[n]*k;
      st.anim.headDy=(st.anim.headDy||0)+g.headDy*k;
    }
  }
  for(const [id,hero] of api.actors){
    const draw=hero.draw;
    hero.draw=st=>{
      if(st&&night!=null&&st.lightV8)st.lightV8.nightMix=night;
      if(st?.anim)legs(id,st);
      return draw(st);
    };
  }
  // Lấy bộ chỉnh màu từ chính lượt vẽ cuối, không sửa động cơ gốc.
  function findGrade(){
    const {renderer:r}=api,render=r.render;
    r.render=function(scene,...rest){
      const u=scene.material?.uniforms;
      if(u?.uGain&&u.uVig)grade=u;
      return render.call(this,scene,...rest);
    };
    try{api.post.render()}finally{r.render=render}
    need(grade,'không thấy lớp chỉnh màu');
  }
  function collect(){
    const items=[],num=(o,k)=>items.push({get:()=>o[k],set:v=>{o[k]=v}}),vec=o=>items.push({get:()=>o.toArray(),set:v=>o.fromArray(v)});
    const mats=new Set([api.dome.dome.material]);
    const light=o=>{
      const point=o.isPointLight||o.isSpotLight;
      if(point)items.push({lamp:true,get:()=>[o.intensity,...o.color.toArray(),...o.position.toArray()],
        set:v=>{o.intensity=v[0];o.color.fromArray(v,1);o.position.fromArray(v,4)}});
      else{num(o,'intensity');vec(o.color);if(o.groundColor)vec(o.groundColor);if(o.isDirectionalLight)vec(o.position)}
    };
    api.scene.traverse(o=>{if(o.isLight)light(o);for(const m of [o.material].flat())if(m)mats.add(m)});
    for(const m of mats){
      if(m.color)vec(m.color);
      if(m.emissive)vec(m.emissive);
      for(const k of ['emissiveIntensity','envMapIntensity'])if(typeof m[k]==='number')num(m,k);
    }
    if(typeof api.scene.environmentIntensity==='number')num(api.scene,'environmentIntensity');
    for(const k of ['uLift','uGain','uSat'])vec(grade[k].value);
    num(grade.uVig,'value');
    return items;
  }
  const read=()=>list.map(x=>x.get()),write=v=>list.forEach((x,i)=>x.set(v[i]));
  const same=(a,b)=>Array.isArray(a)?a.every((x,i)=>Math.abs(x-b[i])<1e-6):Math.abs(a-b)<1e-6;
  // Chụp ánh sáng đầu cảnh sau. Không vẽ vai, vì vai đang theo cảnh hiện tại.
  function goal(s,next){
    const old=goals.get(s);
    // Nắm tay của khop14 thêm vật liệu giữa chừng thì danh sách dài ra, bản chụp cũ không còn khớp
    if(old?.next===next&&old.values.length===list.length)return old;
    const draws=[...api.actors.values()].map(h=>[h,h.draw]);
    draws.forEach(([h])=>h.draw=()=>{});
    try{
      inner(next.a/30);
      if(!grade)findGrade();
      list=collect();inner(next.a/30);
      const g={next,values:read()};goals.set(s,g);return g;
    }finally{draws.forEach(([h,d])=>h.draw=d);base=null}
  }
  api.pose=t=>{
    const f=Math.min(p.frames-1,Math.max(0,t*30)),i=p.shots.findIndex(s=>s.a<=Math.floor(f+1e-6)&&Math.floor(f+1e-6)<s.b),s=p.shots[i];
    clock=f;
    if(base){write(base);base=null}
    night=null;api.troi14={from:s.time,to:s.time,k:0};
    if(!s.truot&&!s.sangDan)return inner(t);
    const next=p.shots[i+1],g=goal(s,next),u=clamp((f-s.a)/Math.max(1,s.b-s.a)),k=u*u*(3-2*u);
    api.troi14={from:s.time,to:next.time,k};
    night=(s.time==='night'?1-k:0)+(next.time==='night'?k:0);
    const orig=s.camera;
    try{
      // Bản chỉnh máy của Studio, nếu có, vẫn được ưu tiên.
      if(s.truot&&!Object.keys(s.studio?.camera||{}).length)s.camera={...slideAt(s,f),stop:s.a,angle:orig.angle};
      inner(t);
    }finally{s.camera=orig}
    base=read();
    list.forEach((x,j)=>{
      const a=base[j],b=g.values[j];
      if(same(a,b))return;
      if(x.lamp){
        // Đèn khác chỗ thì tắt dần ở chỗ cũ rồi sáng dần ở chỗ mới, không cho đèn bay.
        const moved=a.slice(4).some((v,n)=>Math.abs(v-b[4+n])>1e-4);
        x.set(!moved?mix(a,b,k):k<.5?[a[0]*(1-2*k),...a.slice(1)]:[b[0]*(2*k-1),...b.slice(1)]);
      }else x.set(Array.isArray(a)?mix(a,b,k):a+(b-a)*k);
    });
  };
}
