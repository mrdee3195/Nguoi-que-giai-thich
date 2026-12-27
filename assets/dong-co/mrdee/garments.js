import {view} from './camera.js';
import {actorAt} from '../nhip-v9.js';
import {appearance} from './library.js';
import {swatch} from './wardrobe.js';
import {newBottoms} from './tailor.js';
import {dressDetailed} from './tailor-detail.js';
import {detailed,isDressed} from './tailoring.js';
import {wristSwatch} from './fit.js';

// Select once per edited shot, not per frame. A rack focus, zoom or step must
// never switch texture density mid-shot. Limit large cards in crowd scenes.
export function densities(plan,shot){
 const edit=shot.studio,levels=new Map();
 const roles=Object.entries(shot.actors).filter(([id])=>detailed(plan,edit.actors?.[id]));
 if(!roles.length)return levels;
 const sizes=roles.map(([id,a])=>{
   let max=0;
   for(const u of [0,.25,.5,.75,1]){
     const f=shot.a+u*(shot.b-shot.a-1);
     const {eye,fov}=view(plan,shot,f,edit);
     const [x,y,z]=actorAt(a,shot,f);
     // One head is 0.5 world units. Measure against the 1920px master,
     // not the proxy viewport, so proxy and export agree.
     const d=Math.max(.1,Math.hypot(x-eye[0],y+.94-eye[1],z-eye[2]));
     max=Math.max(max,480/(d*Math.tan(fov*Math.PI/360)));
   }
   return {id,max};
 }).sort((a,b)=>b.max-a.max);
 sizes.forEach(({id,max},i)=>levels.set(id,i<2&&max>465?2.5:i<4&&max>265?1.5:1));
 return levels;
}
function detailPhoto(base,e,back,waist){
 const wholeLeg=waist&&(newBottoms[e.pants]||e.dress&&e.dress!=='original');
 const spec={...base},D=wholeLeg?338:610,card=document.createElement('canvas');
 card.width=724;card.height=612;
 appearance({spec},base,e);
 if(isDressed(e))dressDetailed(spec,base,e);
 const y=wholeLeg?(spec.foot||2.68)-1.934:(spec.foot||2.68)-(waist?(spec.bodyBot||1.42)+.12:.96);
 window.StickKit.drawCharacter(card.getContext('2d'),spec,{x:card.width/2,y:card.height/2+D*y,D,back,shadow:false});
 return card;
}
export function installGarments(api){
 const studio=window.mrdee,base=new Map(),cards=new Map(),plan=api.plan;
 const cameras=new Map(studio.base.map(s=>[s.id,s.camera]));
 const decisions=new WeakMap();
 for(const [id,h] of api.actors){
   base.set(id,{...h.spec});
   const tex=h.mesh.material.map,canvas=tex.image;
   const {width,height}=canvas;
   let scale=1,generation=0;
   const resize=value=>{
     if(scale===value)return;
     // CanvasTexture storage is immutable after upload. Dispose the GPU
     // allocation before reallocating the same source for color and depth.
     tex.dispose();
     canvas.width=Math.round(width*value);canvas.height=Math.round(height*value);
     canvas.getContext('2d').setTransform(canvas.width/width,0,0,canvas.height/height,0,0);
     scale=value;generation++;
   };
   cards.set(id,{resize,get generation(){return generation},get scale(){return scale}});
   const draw=h.draw;
   h.draw=st=>{
     if(!st)resize(1);
     return draw(st);
   };
 }
 const perform=api.perform10;
 api.perform10=ctx=>{
   perform(ctx);
   const {id,shot,st}=ctx,card=cards.get(id);
   if(!card)return;
   const e=shot.studio.actors?.[id];
   const on=detailed(plan,e);
   if(on){
     if(!decisions.has(shot))decisions.set(shot,densities(plan,{...shot,camera:cameras.get(shot.id)}));
     card.resize(decisions.get(shot).get(id));
     dressDetailed(api.actors.get(id).spec,base.get(id),e,st);
   }else card.resize(1);
   // Include the storage generation so a seek back to a held pose cannot
   // leave the card blank after reclaiming its high-density canvas.
   if(on||card.generation)st.propKey=[st.propKey,on,card.scale,card.generation];
 };
 const portrait=studio.portrait;
 studio.portrait=(id,e,slot)=>{
   if(slot==='watch'||slot==='bracelet')return wristSwatch(slot,e[slot]);
   const model=base.get(id);
   if(!model||!isDressed(e))return portrait(id,e,slot);
   if(slot==='seams'||slot==='seamsBack'||slot==='waist')return detailPhoto(model,e,slot==='seamsBack',slot==='waist');
   if(!detailed(plan,e)&&['outfit','side','turnFront','turnBack'].includes(slot))return portrait(id,e,slot);
   return swatch(window.StickKit,model,e,slot,(hero,base,edit)=>{
     appearance(hero,base,edit);
     dressDetailed(hero.spec,base,edit);
   });
 };
}
