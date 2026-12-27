// Nhật ký kỹ thuật của tập, chỉ ghi trong thư mục tập.
import fs from 'node:fs';
import path from 'node:path';
import {atomic,readJSON,within,digest} from './catalog.mjs';

const stamp=()=>new Date().toLocaleString('sv-SE',{timeZone:'Asia/Ho_Chi_Minh'});
const local=(folder,name)=>within(folder,'.mrdee/context/'+name);
const maybe=file=>fs.existsSync(file)?readJSON(file):null;

export function summary(folder){
 const seg=maybe(local(folder,'segments.json'));
 const motion=maybe(local(folder,'motion.json')),history=maybe(local(folder,'latest.json'))?.history||[];
 const t=within(folder,'timeline-v9.json');
 const rev=fs.existsSync(t)?digest(fs.readFileSync(t)):null;
 return {version:14,last:history.at(-1),segments:seg?.revision===rev?seg:null,
   motion:motion?.revision===rev?{checked:motion.shots.length,total:motion.total,blocked:motion.blocked,review:motion.review}:null};
}
export function record14(folder,action,revision,stats){
 const entry={time:stamp(),pid:process.pid,action,revision,...stats};
 const log=local(folder,'events14.jsonl');
 fs.mkdirSync(path.dirname(log),{recursive:true});
 fs.appendFileSync(log,JSON.stringify(entry)+'\n');
 if(['draft-ok','harvest','error','frames-ok','motion-ok'].includes(action))atomic(local(folder,'report14.json'),summary(folder));
}
export function track(folder,stage){
 if(!['script','cast','board','voice','mix','render','fix','qa','harvest'].includes(stage))throw Error('Sai bước');
 atomic(local(folder,'track14.json'),{stage});
}
