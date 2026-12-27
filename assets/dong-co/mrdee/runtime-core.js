import {direction} from './performance.js';
import {cinema} from './cinema.js';
import {thumbnails} from './thumbnails.js';
import {lookKeys,swatch} from './wardrobe.js';
import {THREE as T} from '../dong-co.js';
import {shotAt,shutterV9} from '../nhip-v9.js';
import {view} from './camera.js';
import {appearance,act} from './library.js';
import {environment,focusPass} from './scene.js';
import {edited,validate} from './state.js';

// The editor and frame exporter call the same V10 pose, lighting and AA pipeline.
export async function mount11(api,words){
 const p=api.plan;
 const q=new URLSearchParams(location.search);
 const look13=q.get('compare')==='V12'&&!q.has('render')?null:cinema(api);
 if(!p.v11||p.v11.version!==11)throw Error('Thiếu MrDee Studio V11');
 const direct=look13?direction(p,words):null;
 const originals=p.shots.slice(),maps=new Map(),env=environment(api),focus=focusPass(api);
 const render=api.post.render.bind(api.post),pose=api.pose,perform=api.perform10;
 let current,viewpoint,selected;
 const ray=new T.Raycaster();
 const propDefaults=new Map();
 for(const [id,obj] of api.props)propDefaults.set(id,[...obj.grip]);
 for(const [id,hero] of api.actors)maps.set(id,{...hero.spec});
 const initial={version:11,shots:Object.fromEntries(originals.map(s=>[s.id,s.studio||{}]))};
 const active=new Map();
 async function change(state){
   validate(p,state);
   const shots=[];
   for(const orig of originals){
     const e=state.shots[orig.id]||{},key=JSON.stringify(e);
     let slot=active.get(orig.id);
     if(slot?.key!==key){
       const shot=edited(orig,e);
       await env.prepare(shot);
       slot={key,shot};active.set(orig.id,slot);
     }
     shots.push(slot.shot);
   }
   p.shots=shots;
 }
 await change(initial);
 api.post.render=()=>focus(viewpoint?.focus,render);
 api.perform10=ctx=>{
   perform?.(ctx);
   const e=ctx.shot.studio.actors?.[ctx.id]||{};
   appearance(api.actors.get(ctx.id),maps.get(ctx.id),e,ctx.st);
   act(ctx.st,e,ctx.u,ctx);
   direct?.(ctx);
   ctx.st.propKey=[ctx.st.propKey,...lookKeys.map(k=>e[k])];
 };
 // Archived V9 has no perform10 wrapper. Keep its own motion and shutter.
 if(!p.v10){
   for(const [id,hero] of api.actors){
     const draw=hero.draw;
     hero.draw=st=>{
       if(st)api.perform10({id,st,shot:current,u:clock-current.a/30,t:clock});
       return draw(st);
     };
   }
   const shutter=i=>shutterV9(p,Math.min(p.frames-1,i));
   api.renderAt=t=>api.frame(t,api.pose,shutter(Math.round(t*30)));
   api.exportV9=()=>api.exportFrames(p.frames/30,api.pose,shutter);
 }
 let clock=0;
 api.pose=t=>{
   clock=t;
   const f=Math.min(p.frames-1,Math.max(0,t*30)),s=current=shotAt(p,Math.floor(f+1e-6));
   const orig=s.camera,e=s.studio;
   const props=p.props,events=p.events;
   try{
     if(e.props&&Object.keys(e.props).length){p.props={...props};p.events=events.slice()}
     for(const [id,b] of api.props){
       const d=e.props?.[id],scale=d?.scale??1;
       b.pivot.scale.setScalar(scale);b.grip=propDefaults.get(id);
       if(!d)continue;
       const move=v=>v.map((x,i)=>x+(d.shift?.[i]||0)),angle=(d.turn||0)*Math.PI/180;
       p.props[id]={...props[id],pos:move(props[id].pos),turn:(props[id].turn||0)+angle};
       p.events=p.events.map(k=>k.prop===id&&k.begin!=null?{...k,from:move(k.from),to:move(k.to),turn:(k.turn??props[id].turn??0)+angle}:k);
     }
     viewpoint=view(p,s,f,e);
     s.camera={...viewpoint,stop:s.a,angle:orig.angle};
     pose(t);
     if(viewpoint.roll){api.camera.rotateZ(viewpoint.roll);api.camera.updateMatrixWorld()}
     env.show(s,t);
     look13?.(s,t);window.__v9Frame.v13=!!look13;
     window.__v9Frame.v11=true;
   }finally{s.camera=orig;p.props=props;p.events=events}
 };
 function objects(){
   const result=[];
   for(const [id,h] of api.actors)if(h.mesh.visible)result.push(['actor',id,h.mesh]);
   for(const [id,b] of api.props)if(b.pivot.visible)result.push(['prop',id,b.pivot]);
   for(const [key,g] of env.decor)if(g.visible)result.push(['extra',key.split('|')[1],g]);
   return result;
 }
 function pick(x,y){
   ray.setFromCamera(new T.Vector2(2*x-1,1-2*y),api.camera);
   const hits=[];
   for(const [type,id,g] of objects()){
     const hit=ray.intersectObject(g,true)[0];
     if(!hit)continue;
     if(type==='actor'&&hit.uv){
       const canvas=g.material.map.image;
       if(canvas.getContext('2d').getImageData(Math.floor(hit.uv.x*canvas.width),Math.floor((1-hit.uv.y)*canvas.height),1,1).data[3]<64)continue;
     }
     hits.push({type,id,d:hit.distance});
   }
   return hits.sort((a,b)=>a.d-b.d)[0];
 }
 function inspect(deep=false){
   const warnings=[],c=api.camera;
   api.scene.updateMatrixWorld(true);
   const obstacles=api.scene.children.filter(o=>o.visible&&o.isGroup);
   for(const [kind,id,g] of objects()){
     if(kind!=='actor')continue;
     if(deep){
       const mat=g.material,pic=mat.map.image;
       if(!mat.depthWrite||mat.opacity<.99||mat.alphaTest<.45)warnings.push('Kiểm tra lớp che · '+id);
       const mid=pic.getContext('2d').getImageData(Math.floor(pic.width*.48),Math.floor(pic.height*.565),Math.floor(pic.width*.04),Math.floor(pic.height*.039)).data;
       let faint=0;
       for(let j=3;j<mid.length;j+=4)if(mid[j]>20&&mid[j]<235)faint++;
       if(faint>mid.length*.08)warnings.push('Rà độ đục áo · '+id);
     }
     const head=g.position.clone();head.y+=1.34;
     const v=head.clone().project(c);
     if(Math.abs(v.x)>1||Math.abs(v.y)>1||Math.abs(v.z)>1)warnings.push('Đầu ngoài khung · '+id);
     const toward=head.clone().sub(c.position);
     ray.set(c.position,toward.clone().normalize());ray.far=toward.length()-.035;
     const blocking=ray.intersectObjects(obstacles,true).find(h=>{
       const mat=h.object.material;
       if(!mat||mat.opacity<=.75||mat.blending===T.AdditiveBlending||!mat.colorWrite)return false;
       for(let o=h.object;o;o=o.parent)if(!o.visible)return false;
       const pic=mat.map?.image;
       if((mat.alphaTest||mat.transparent)&&h.uv&&pic?.getContext){
         const uv=mat.map.transformUv(h.uv.clone());
         return pic.getContext('2d').getImageData(Math.floor(uv.x*pic.width),Math.floor(uv.y*pic.height),1,1).data[3]>190;
       }
       return true;
     });
     if(blocking)warnings.push('Rà vật chắn mặt · '+id);
     ray.far=Infinity;
   }
   for(const [id,b] of api.props)if(b.pivot.visible&&b.state?.owner){
     const actor=api.actors.get(b.state.owner);
     const pos=b.pivot.localToWorld(new T.Vector3(...b.grip));
     if(actor?.mesh.visible&&pos.distanceTo(actor.mesh.position.clone().add(new T.Vector3(0,1,0)))>1.15)
       warnings.push('Kiểm tra tầm với · '+id);
   }
   if(deep)for(const [id,b] of api.props)if(b.pivot.visible&&b.state&&/phone|cell|mobile/i.test(id)){
     const v=b.pivot.getWorldPosition(new T.Vector3()).project(c);
     if(Math.abs(v.x)>.99||Math.abs(v.y)>.99)warnings.push('Kiểm tra điện thoại sát mép · '+id);
     else if(pick((1+v.x)*.5,(1-v.y)*.5)?.id!==id)warnings.push('Vật che điện thoại · '+id);
   }
   return warnings;
 }
 window.mrdee={look13:!!look13,thumbnail:thumbnails(api),portrait:(id,e,slot)=>swatch(window.StickKit,maps.get(id),e,slot,appearance),plan:p,base:originals,words,change,pick,inspect,canvas:api.canvas,seek:t=>api.renderAt(t)};
}
