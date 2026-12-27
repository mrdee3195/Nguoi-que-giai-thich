import {library} from './sfx14.mjs';
import {lookKeys} from './wardrobe.js';
import fs from 'node:fs';
import path from 'node:path';
import {createHash} from 'node:crypto';
import {presets,groups} from './library.js';

export const digest=x=>createHash('sha256').update(x).digest('hex');
export const readJSON=file=>JSON.parse(fs.readFileSync(file,'utf8').replace(/^\uFEFF/,''));
export function atomic(file,data){
 const tmp=file+'.'+process.pid+'.tmp';
 fs.mkdirSync(path.dirname(file),{recursive:true});
 fs.writeFileSync(tmp,JSON.stringify(data,null,2)+'\n');
 fs.renameSync(tmp,file);
}
export function within(base,name){
 const resolved=path.resolve(base,name),rel=path.relative(base,resolved);
 if(rel.startsWith('..')||path.isAbsolute(rel)||/[\0:]/.test(rel))throw Error('Ngoài thư mục');
 let parent=resolved;
 while(!fs.existsSync(parent)&&parent!==base)parent=path.dirname(parent);
 const real=path.relative(fs.realpathSync(base),fs.realpathSync(parent));
 if(real.startsWith('..')||path.isAbsolute(real))throw Error('Liên kết ra ngoài');
 return resolved;
}
export const files=dir=>fs.existsSync(dir)?fs.readdirSync(dir,{withFileTypes:true}).filter(x=>!x.isSymbolicLink()).sort((a,b)=>a.name.localeCompare(b.name)):[];
const titles={ceramic_vase_02:'Bình sứ',desk_lamp_arm_01:'Đèn bàn',metal_office_desk:'Bàn làm việc',potted_plant_01:'Chậu cây',painted_wooden_stool:'Ghế gỗ',WoodenTable_01:'Bàn gỗ',Lantern_01:'Đèn lồng',rock_07:'Đá',stylized_tree_01:'Cây xanh',flower_green_tree:'Cây hoa',stationery_supplies:'Văn phòng phẩm',dat:'Đặt vật',cam:'Cầm lên',giot:'Giọt nước',phong:'Nền phòng',suoi:'Dòng suối',gio:'Gió',chuot:'Nhấp chuột',giay:'Giấy',phim:'Bàn phím','dap-tay':'Vỗ tay'};
export function catalog(root,cameras){
 const items=[],seen=new Set();
 function collect(group,folder,regex,source,deep=false){
   const dir=within(root,folder);
   for(const it of files(dir)){
    const file=folder+'/'+it.name;
    if(it.isDirectory()&&deep){collect(group,file,regex,source);continue}
    if(!it.isFile()||!regex.test(it.name))continue;
    const id=group+':'+file,stem=it.name.replace(/(\_1k)?\.[^.]+$/,'');
    // Binary audio deduplication. glTFs can reference different neighbouring files.
    let sha;
    if(group==='sound'){
      sha=digest(fs.readFileSync(within(root,file)));
      if(seen.has(sha))continue;
      seen.add(sha);
    }
    items.push({id,group,name:titles[stem]||stem.replace(/^\d+[_-]/,'').replaceAll('_',' '),file,source,sha});
   }
 }
 for(const [group,bank] of Object.entries({...presets,camera:cameras})){
   for(const [key,name] of Object.entries(bank))items.push({group,id:group+':'+key,key,name});
 }
 collect('model','tai-nguyen/glb',/\.glb$/i,'GLB');
 collect('model','tai-nguyen/polyhaven/gltf',/\.gltf$/i,'Poly Haven',true);
 collect('model','tai-nguyen/mrdee/models',/\.glb$/i,'Kho cá nhân');
 for(const a of library(root,within))if(!seen.has(a.sha)){items.push(a);seen.add(a.sha)}
 collect('sound','tai-nguyen/sfx-foley',/\.(wav|ogg|mp3)$/i,'Foley');
 collect('sound','tai-nguyen/mrdee/sfx',/\.(wav|ogg|mp3)$/i,'Kho cá nhân');
 collect('music','tai-nguyen/nhac-sao-healing',/\.(mp3|wav|ogg)$/i,'Nhạc có sẵn');
 collect('music','tai-nguyen/mrdee/music',/\.(mp3|wav|ogg)$/i,'Kho cá nhân');
 for(const it of files(path.join(root,'VIDEO'))){
   if(!it.isDirectory())continue;
   const folder='VIDEO/'+it.name;
   const saved=within(root,folder+'/kho-mrdee.json');
   if(!fs.existsSync(saved))continue;
   const savedItems=readJSON(saved).items||[];
   for(const a of savedItems)if(Object.hasOwn(groups,a.group)&&a.recipe)items.push({...a,source:it.name});
   collect('sound',folder+'/am-thanh/sfx',/\.(wav|ogg|mp3)$/i,it.name);
 }
 return items;
}
// Run only after final sign-off. Preserve scene recipes, never clone audio or video.
export function harvest(folder,plan){
 if(!plan.v11||!plan.ready||plan.demo)throw Error('Chưa đủ duyệt');
 const list=new Map();
 function add(group,name,recipe){
   if(!recipe||!Object.keys(recipe).length)return;
   const id=group+':'+digest(JSON.stringify(recipe)).slice(0,18);
   if(!list.has(id))list.set(id,{id,group,name,recipe});
 }
 for(const s of plan.shots){
   const e=s.studio||{};
   for(const [id,a] of Object.entries(e.actors||{})){
     const data=Object.fromEntries(lookKeys.filter(k=>a[k]!=null).map(k=>[k,a[k]]));
     add('person',id+' · '+s.id,data);
   }
   if(e.camera)add('camera',s.id+' · '+s.purpose,e.camera);
   const scene={time:e.time??s.time};
   for(const k of ['room','decor','weather','wind','haze','density','glow','rim','side'])if(e[k]!=null)scene[k]=e[k];
   add('room',s.id+' · '+s.room,scene);
 }
 const file=path.join(folder,'kho-mrdee.json');
 atomic(file,{version:11,items:[...list.values()]});
 return list.size;
}
