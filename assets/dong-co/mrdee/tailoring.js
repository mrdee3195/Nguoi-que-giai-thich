import {newBottoms,trouserTone,dresses,officeShirts,shirtCuts,jackets} from './tailor.js';
// The project default is recorded at creation. Reopening old cuts does not
// migrate them. A costume edit opts just that role/shot into the new library.
const parts=['dress','shirt','middle','outer','pants','person','watch','bracelet','necklace'];
export const isDressed=e=>parts.some(k=>e?.[k]&&e[k]!=='original');
export const detailed=(plan,e)=>isDressed(e)&&(!!shirtCuts[e.shirt]||!!jackets[e.outer]||!!dresses[e.dress]||!!officeShirts[e.shirt]||!!newBottoms[e.pants]||(e.tailoring??plan.v11?.tailoring)==='detail');
export function changeCostume(plan,e,patch){
 if(Object.hasOwn(patch,'tailoring'))return patch;
 if(![...parts,'color','middleColor','outerColor','pantsColor'].some(k=>Object.hasOwn(patch,k)))return patch;
 if(dresses[patch.dress]){
   patch={...patch,shirt:undefined,middle:undefined,outer:undefined,pants:undefined,
     color:undefined,middleColor:undefined,outerColor:undefined,pantsColor:undefined};
 }else if(dresses[e.dress]&&['shirt','middle','outer','pants','color'].some(k=>Object.hasOwn(patch,k))){
   patch={...patch,dress:undefined};
 }
 const cut=!dresses[patch.dress]&&newBottoms[Object.hasOwn(patch,'pants')?patch.pants:e.pants];
 if(cut&&(Object.hasOwn(patch,'pants')||Object.hasOwn(patch,'pantsColor'))){
   const raw=Object.hasOwn(patch,'pantsColor')?patch.pantsColor:e.pantsColor;
   patch={...patch,pantsColor:trouserTone(raw,cut.color)};
 }
 const next={...e,...patch};
 return {...patch,tailoring:isDressed(next)&&plan.v11?.tailoring!=='detail'?'detail':undefined};
}
