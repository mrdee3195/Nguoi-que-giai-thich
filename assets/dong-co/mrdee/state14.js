import {validate as base} from './state.js';

export const waterKinds={stream:'Suối qua đá',ice:'Suối mùa đông',stir:'Khuấy nước đục',settle:'Khuấy rồi lắng'};
export function withoutWater(state){
 let shots;
 for(const [id,e] of Object.entries(state.shots||{})){
   if(!Object.hasOwn(e,'water14'))continue;
   const {water14:w,...rest}=e;
   if(!w||typeof w.kind!=='string'||!Object.hasOwn(waterKinds,w.kind)||
     Object.keys(w).some(k=>!['kind','pos','size','speed','turn'].includes(k))||
     !Array.isArray(w.pos)||w.pos.length!==3||w.pos.some(n=>!Number.isFinite(n)||Math.abs(n)>20)||
     !Number.isFinite(w.size)||w.size<.1||w.size>6||!Number.isFinite(w.turn)||Math.abs(w.turn)>180||
     !Number.isFinite(w.speed)||w.speed<.2||w.speed>2)throw Error('Sai mặt nước · '+id);
   shots??={...state.shots};shots[id]=rest;
 }
 return shots?{...state,shots}:state;
}
export function validate(p,state){base(p,withoutWater(state))}
