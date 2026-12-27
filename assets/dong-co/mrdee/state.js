// The base schema is still authoritative for all other actors and controls.
import {validate as base} from './state-core.js';
export {edited,empty,visual,renderState} from './state-core.js';
export function validate(p,state){
 if(p.v11?.tailoring!==undefined&&p.v11.tailoring!=='detail')throw Error('Sai thư viện trang phục');
 let shots;
 for(const s of p.shots){
   const edit=state.shots?.[s.id];
   for(const [id,a] of Object.entries(edit?.actors||{})){
     if(!a||!Object.hasOwn(a,'tailoring'))continue;
     if(a.tailoring!=='detail')throw Error('Không thể đổi trang phục · '+s.id);
     const {tailoring,...rest}=a;
     shots??={...state.shots};
     const current=shots[s.id];
     shots[s.id]={...current,actors:{...current.actors,[id]:rest}};
   }
 }
 base(p,shots?{...state,shots}:state);
}
