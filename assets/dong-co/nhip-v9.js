// V9. Integer frames on disk, absolute seconds at the renderer boundary.
export const fps=30;
const clamp=x=>Math.min(1,Math.max(0,x));
export const smooth=x=>{const u=clamp(x); return u*u*(3-2*u)};
export const mix=(a,b,k)=>k===1?[...b]:a.map((v,i)=>v+(b[i]-v)*k);
const valid=(ok,msg)=>{if(!ok)throw Error('V9: '+msg)};
const xyz=a=>Array.isArray(a)&&a.length===3&&a.every(Number.isFinite);
const impacts=[0,.13,.39,.52];
const norm=s=>s.toLowerCase().normalize('NFC').replace(/[^\p{L}\p{N}]/gu,'');
const unique=(arr,key)=>{
  const ids=new Set();
  for(const row of arr){
    const id=row[key];
    valid(typeof id==='string' && id.length && !ids.has(id),'trùng hoặc thiếu '+key+' '+id);
    ids.add(id);
  }
};
export function compileV9(plan,words=[]){
  const p=structuredClone(plan), anchors={};
  valid(p.version===9 && p.shots?.length,'thiếu cảnh hoặc sai phiên bản');
  const tokens=words.map(w=>norm(w.w));
  let cursor=0;
  for(const [id,phrase] of Object.entries(p.anchors||{})){
    const target=phrase.trim().split(/\s+/).map(norm);
    const idx=tokens.findIndex((_,i)=>i>=cursor&&target.every((v,j)=>tokens[i+j]===v));
    valid(idx>=0&&target.length&&target[0],'không tìm thấy neo '+id+' / '+phrase);
    anchors[id]=words[idx].s;cursor=idx+1;
  }
  if(words.length)anchors.end=words.at(-1).e;
  function frame(t){
    const sec=typeof t==='number'?t:typeof t==='string'?anchors[t]:anchors[t?.anchor]+(t?.offset??0);
    valid(Number.isFinite(sec)&&sec>=0,'mốc không hợp lệ '+JSON.stringify(t));
    return Math.round(fps*sec);
  }
  p.frames=frame(p.duration);p.fps=fps;p.times=anchors;
  p.events??=[];p.props??={};p.cast??={};p.ambience??=[];
  unique(p.shots,'id');unique(p.events,'id');
  unique(Object.values(p.cast),'identity');
  const numbers=Object.values(p.cast).filter(a=>a.number!=null).map(a=>({jersey:String(a.team||'')+'-'+a.number}));
  unique(numbers,'jersey');
  for(const [id,o] of Object.entries(p.props)){
    valid(!Object.hasOwn(p.cast,id)&&xyz(o.pos),'đạo cụ '+id);
    valid(!o.owner||Object.hasOwn(p.cast,o.owner),'người giữ '+id);
    valid(!o.side||['L','R'].includes(o.side),'tay '+id);
    valid(!o.owner||!Object.values(p.props).some(q=>q!==o&&q.owner===o.owner&&(q.side||'R')===(o.side||'R')),'tay đã có vật '+id);
  }
  p.warnings=[];
  let screens=0;
  for(const [i,s] of p.shots.entries()){
    s.a=frame(s.start);s.b=i+1<p.shots.length?frame(p.shots[i+1].start):p.frames;
    valid((i||s.a===0)&&s.b>s.a,'thứ tự cảnh '+s.id);
    valid(['dawn','day','sunset','night'].includes(s.time)&&s.room&&s.purpose,'giờ, phòng, mục đích '+s.id);
    s.actors??={};s.show??=[];
    for(const [id,a] of Object.entries(s.actors)){
      valid(Object.hasOwn(p.cast,id)&&xyz(a.pos)&&(!a.to||xyz(a.to)),'vai '+id+' / '+s.id);
    }
    for(const id of s.show)valid(Object.hasOwn(p.props,id),'không có vật '+id);
    valid(new Set(s.show).size===s.show.length,'trùng vật '+s.id);
    const c=s.camera;
    valid(xyz(c?.eye)&&xyz(c?.look)&&(!c.endEye||xyz(c.endEye))&&(!c.endLook||xyz(c.endLook)),'máy '+s.id);
    c.stop=c.hold? s.a : c.settle!=null?frame(c.settle):s.b-1;
    valid(c.stop>=s.a&&c.stop<s.b,'mốc dừng máy '+s.id);
    valid(!s.avoid||s.avoid.every(r=>r.length===2&&r[0]>=0&&r[0]<r[1]&&r[1]<=1920),'vùng chữ '+s.id);
    if(s.screen)screens+=s.b-s.a;
    if(i&&s.screen&&p.shots[i-1].screen)p.warnings.push('Liền hai màn hình tại '+s.id);
    if(i>=2&&p.shots.slice(i-2,i+1).every(x=>x.camera.angle===c.angle)&&c.angle)
      p.warnings.push('Ba góc '+c.angle+' liên tiếp tại '+s.id);
    if(s.screen && c.stop>s.a)p.warnings.push('Máy đang đi khi đọc '+s.id);
  }
  p.screenSeconds=screens/fps;
  for(const g of p.gallops??[]){
    g.a=frame(g.start);g.b=frame(g.end);
    valid(g.id&&g.stride>0&&g.speed>0&&g.a<g.b&&g.b<=p.frames,'nhịp phi '+g.id);
    const cycle=g.stride/g.speed;
    if(g.sounds?.length){
      for(let i=0;g.a+i*cycle*fps<g.b;i++){
        for(const [foot,phase] of impacts.entries()){
          const f=g.a+Math.round((i+phase)*cycle*fps);
          if(f<g.b)p.events.push({id:g.id+'-'+i+'-'+foot,kind:'hoof',at:f/fps,
            sound:g.sounds[(i+foot)%g.sounds.length]});
        }
      }
    }
  }
  unique(p.events,'id');
  for(const e of p.events){
    e.f=frame(e.at);
    valid(e.f<p.frames,'ngoài phim '+e.id);
    if(e.actor)valid(Object.hasOwn(p.cast,e.actor),'vai '+e.actor);
    if(e.target)valid(xyz(e.target)||Object.hasOwn(p.props,e.target)||Object.hasOwn(p.cast,e.target),'đích '+e.id);
    if(e.kind==='look')valid(e.actor&&e.target,'nhìn '+e.id);
    if(e.kind==='screen')valid(Object.hasOwn(p.props,e.prop)&&e.power>=0&&e.power<=1,'màn hình '+e.id);
    if(e.kind==='place'||e.kind==='pickup'){
      valid(e.actor&&Object.hasOwn(p.props,e.prop)&&xyz(e.to),'tiếp xúc '+e.id);
      e.lead??=12;e.release??=8;
      valid([e.lead,e.release].every(x=>Number.isInteger(x)&&x>0),'nhịp tay '+e.id);
      e.begin=e.kind==='place'?e.f-e.lead:e.f;
      e.end=e.kind==='place'?e.f:e.f+e.lead;
      valid(e.f-e.lead>=0&&e.end<p.frames,'thiếu thời gian chạm '+e.id);
      const s=shotAt(p,e.f);
      valid(s.actors[e.actor]&&s.show.includes(e.prop),'thiếu tay hoặc vật tại '+e.id);
    }
    if(e.kind==='look')valid(shotAt(p,e.f).actors[e.actor],'thiếu vai '+e.actor);
    if(e.sound)valid(e.sound.file && Math.abs(e.sound.pan??0)<=1,'âm '+e.id);
  }
  p.events.sort((a,b)=>a.f-b.f);
  const state=structuredClone(p.props),hands=new Map(),busy=new Map();
  const occupy=(o,id)=>{
    if(!o.owner)return;
    const key=o.owner+':'+(o.side||'R');
    valid(!hands.has(key),'tay đang bận '+key);hands.set(key,id);
  };
  for(const [id,o] of Object.entries(state))occupy(o,id);
  for(const e of p.events.filter(e=>e.begin!=null)){
    const o=state[e.prop],put=e.kind==='place';
    valid((o.until??-1)<=e.begin,'động tác chồng '+e.id);
    valid(put?o.owner===e.actor:!o.owner,'sai người giữ '+e.id);
    e.side=put?(o.side||'R'):(e.side||'R');
    valid(['L','R'].includes(e.side),'tay '+e.id);
    const key=e.actor+':'+e.side;
    const start=e.f-e.lead;
    valid((busy.get(key)??-1)<=start,'chưa rút tay '+e.id);
    busy.set(key,put?e.f+e.release:e.end);
    if(!put)valid((o.until??-1)<=start,'vật còn đang di chuyển '+e.id);
    e.from=o.pos;o.pos=e.to;o.until=e.end;
    if(put){hands.delete(key);o.owner=null}
    else{o.owner=e.actor;o.side=e.side;occupy(o,e.prop)}
  }
  for(const bed of p.ambience){
    bed.a=frame(bed.start);bed.b=frame(bed.end);
    valid(bed.file&&bed.a<bed.b&&bed.b<=p.frames,'âm phòng');
  }
  return p;
}

export const shotAt=(p,f)=>p.shots.find(s=>s.a<=f&&f<s.b);
export function cameraAt(s,f){
  const c=s.camera,u=c.stop<=s.a?0:smooth((f-s.a)/(c.stop-s.a));
  return {eye:mix(c.eye,c.endEye||c.eye,u),look:mix(c.look,c.endLook||c.look,u),fov:c.fov??36};
}
// No integration or previous-frame state. Cuts, random seeks and shutter samples agree.
export function propAt(p,id,f){
  const o=p.props[id];
  let pos=o.pos,owner=o.owner,side=o.side||'R',weight=owner?1:0,turn=o.turn??0,power=o.power??0;
  for(const e of p.events){
    if(e.prop!==id)continue;
    if(e.kind==='screen' && f>=e.f)power=e.power;
    if(e.begin==null)continue;
    if(f<e.f-e.lead)continue;
    const u=clamp((f-e.begin)/(e.end-e.begin)),travel=smooth(u);
    pos=mix(e.from,e.to,travel);
    pos[1]+=(e.arc??.04)*4*travel*(1-travel);
    turn+=((e.turn??turn)-turn)*travel;
    side=e.side;owner=e.actor;
    weight=e.kind==='place'?1-smooth((f-e.f)/e.release):smooth((f-e.f+e.lead)/e.lead);
    if(!weight)owner=null;
  }
  return {pos,owner,side,weight,turn,power};
}
export function actorAt(a,s,f){
  const k=clamp((f-s.a)/Math.max(1,s.b-s.a-1));
  return a.to?mix(a.pos,a.to,smooth(k)):a.pos;
}
// During stance the foot compensates the exact distance moved by the pelvis.
export function stepV9(distance,stride=.54){
  const phase=distance/stride, feet={};
  for(const [side,offset] of [['L',0],['R',.5]]){
    const u=((phase+offset)%1+1)%1,w=clamp((u-.55)/.45);
    feet['foot'+side]=stride*(.275-u+smooth(w))/.5;
    feet['lift'+side]=.12*Math.sin(Math.PI*w)**2;
  }
  return {...feet,headDy:.015*Math.cos(phase*4*Math.PI)};
}
// One stride per cycle. Hoof impacts share the same phase as sound events.
export function gallopV9(distance,stride=4.2){
  const phase=distance/stride;
  const feet=impacts.map(hit=>{
    const u=((phase-hit)%1+1)%1,w=clamp((u-.22)/.78);
    return {stance:u<.22,x:stride*(.11-u+smooth(w)),lift:.38*Math.sin(Math.PI*w)**2};
  });
  return {feet,bob:-.065*Math.cos(phase*2*Math.PI),pitch:.055*Math.sin(phase*2*Math.PI)};
}
export function actingV9(p,id,f,offset){
  let expr,blink=0,x=0,y=0,head=0,tilt=0,brow=0;
  for(const e of p.events){
    if(e.f>f)break;
    if(e.actor!==id||e.kind!=='look')continue;
    if(e.f<shotAt(p,f).a&&!e.persist)continue;
    const dt=f-e.f, [dx,dy]=offset(e),k=smooth(dt/3),h=smooth((dt-3)/7);
    x+=(dx-x)*k;y+=(dy-y)*k;head+=(dx-head)*h;tilt+=(dy-tilt)*h;
    if(dt>=4&&e.expr)expr=e.expr;
    if(e.blink)blink=Math.max(blink,1-Math.abs(dt-2)/2);
    brow+=(e.brow??.03)*Math.sin(Math.PI*clamp((dt-2)/14));
  }
  return {expr,anim:{gazeX:x,gazeY:y,headDx:head*.046,headRot:head*.059+tilt*.035,
    faceShift:head*.049,headDy:tilt*.043,browLift:brow,blink:blink>.4}};
}
export function shutterV9(p,f){
  const s=shotAt(p,f);
  if(!s||s.screen||!s.fast||f===s.a||f===s.b-1||p.events.some(e=>Math.abs(f-e.f)<=1))return {};
  return {shutter:.38,taps:3};
}
