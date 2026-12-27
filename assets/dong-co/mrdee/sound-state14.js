import {validate as validateScene} from './state14.js';

// Keep the scene modules byte-compatible with previously rendered shots.
// Only schema validation sees aliases. Playback and export use the original files.
const shared=/^thu-vien\/sfx\/mrdee-media\/\d\d [\w &-]+\/([\w .()-]+\.mp3)$/;
export function sceneState(state){
 let shots;
 for(const [id,edit] of Object.entries(state.shots??{})){
   if(!Array.isArray(edit?.sounds))continue;
   let changed=false;
   const sounds=edit.sounds.map(cue=>{
     const match=typeof cue?.file==='string'&&shared.exec(cue.file);
     if(!match)return cue;
     changed=true;
     return {...cue,file:'tai-nguyen/mrdee/sfx/'+match[1]};
   });
   if(changed){
     shots??={...state.shots};
     shots[id]={...edit,sounds};
   }
 }
 return shots?{...state,shots}:state;
}
export function validate(plan,state){validateScene(plan,sceneState(state))}
