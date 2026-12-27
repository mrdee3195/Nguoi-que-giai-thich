import {installActions} from './actions14/player.js';
import {mount11 as base} from './runtime.js';
import {withoutWater} from './state14.js';
import {createRiver} from './water14.js';
import {shotAt} from '../nhip-v9.js';
import {caiKhop} from './khop14-canh.js';

// V13 still owns animation, camera, clothes and lights. Only add geometry on opted-in shots.
export async function mount11(api,words){
 await base(api,words);
 caiKhop(api);
 const studio=window.mrdee,plan=api.plan,change=studio.change,pose=api.pose;
 // Quiet dialogue can use a smaller vowel shape without changing syllable timing.
 if(plan.shots.some(s=>Object.values(s.actors||{}).some(a=>a.softSpeech))){
   const perform=api.perform10;
   api.perform10=ctx=>{
     perform?.(ctx);
     if(ctx.speaking && ctx.shot.actors[ctx.id]?.softSpeech && ctx.st.anim.mouth==='wideopen'){
       ctx.st.anim.mouth='open';
     }
   };
 }
 const prepareActions=installActions(api,studio);
 await prepareActions({shots:Object.fromEntries(studio.base.map(s=>[s.id,s.studio||{}]))});
 const groups=new Map();
 let settings=new Map(studio.base.filter(s=>s.water14).map(s=>[s.id,s.water14]));
 studio.water14=true;
 studio.change=async state=>{
   await prepareActions(state);
   await change(withoutWater(state));
   settings=new Map(Object.entries(state.shots||{}).filter(([,e])=>e.water14).map(([id,e])=>[id,e.water14]));
 };
 api.pose=t=>{
   pose(t);
   const s=shotAt(plan,Math.min(plan.frames-1,Math.max(0,Math.floor(t*30+1e-6))));
   const w=settings.get(s.id);
   for(const group of groups.values())group.visible=false;
   if(!w)return;
   if(!groups.has(w.kind)){
     const g=createRiver(w.kind);api.scene.add(g);groups.set(w.kind,g);
   }
   const g=groups.get(w.kind);g.visible=true;
   g.position.fromArray(w.pos);g.rotation.y=w.turn*Math.PI/180;g.scale.setScalar(w.size);
   g.userData.play(s,Math.max(0,t-s.a/30),w.speed);
 };
}
