import {check as checkAction14} from './actions14/catalog.js';
import {lookKeys,colorKeys} from './wardrobe.js';
import {presets,day} from './library.js';
import {cameras} from './camera.js';
export const empty=()=>({version:11,shots:{}});
export const visual=e=>Object.fromEntries(Object.entries(e||{}).filter(([k])=>!['status','note','sounds'].includes(k)));
export const renderState=state=>Object.entries(state.shots).map(([id,{status,note,...edit}])=>[id,edit]).filter(([,v])=>Object.keys(v).length);
const keys=(o,names)=>{if(!o||Object.prototype.toString.call(o)!=='[object Object]'||Object.keys(o).some(k=>!names.includes(k)||['__proto__','constructor','prototype'].includes(k)))throw Error('Dữ liệu sai '+names.join(', '))};
function num(v,min,max){
 if(!Number.isFinite(v)||v<min||v>max)throw Error('Ngoài khoảng '+min+'…'+max);
}
function pos(p){if(!Array.isArray(p)||p.length!==3)throw Error('Cần tọa độ XYZ');p.forEach(x=>num(x,-100,100))}
function choice(v,list){if(v!==undefined&&!Object.hasOwn(list,v))throw Error('Lựa chọn không có '+v)}
const cameraLimits={speed:[.1,5],yaw:[-180,180],height:[-4,6],distance:[.2,4],roll:[-40,40],fov:[16,85],focus:[0,40],nearFocus:[.1,40],farFocus:[.1,40]};
const lightLimits={wind:[0,2],density:[0,.18],glow:[0,6],rim:[0,5],side:[-1,1]};
function checkRanges(data,limits){for(const [key,range] of Object.entries(limits))if(key in data)num(data[key],...range)}
export function validate(p,state){
 if(state.version!==11)throw Error('Sai phiên bản Studio');
 keys(state,['version','shots','music','voice']);
 if('voice' in state&&!(typeof state.voice==='string'&&/^voice\/ban-doc\/[a-f0-9]{64}\.wav$/.test(state.voice)))throw Error('Bản đọc không hợp lệ');
 if('music' in state){
   const m=state.music;
   keys(m,['file','db','duck']);
   if((typeof m.file!=='string'||!/^tai-nguyen\/(nhac-sao-healing|mrdee\/music)\/[\p{L}\p{M}0-9 _().-]+\.(wav|mp3|ogg)$/iu.test(m.file)))throw Error('Chọn bài từ thư viện nhạc');
   num(m.db,-45,-12);num(m.duck,-16,0);
 }
 keys(state.shots,p.shots.map(s=>s.id));
 for(const s of p.shots){
   const e=state.shots[s.id]||{},c=e.camera||{};
   keys(e,['actors','props','camera','time','weather','room','haze','decor','sounds','status','note',...Object.keys(lightLimits)]);
   choice(e.time,day);choice(e.room,presets.room);choice(e.weather,presets.weather);
   if(e.status&&!['ok','fix','pending'].includes(e.status))throw Error('Trạng thái');
   if(e.note!==undefined&&(typeof e.note!=='string'||e.note.length>500))throw Error('Ghi chú tối đa 500 ký tự');
   checkRanges(e,lightLimits);
   if(e.haze&&!/^#[0-9a-f]{6}$/i.test(e.haze))throw Error('Màu sương');
   keys(c,['target','from','preset','linear',...Object.keys(cameraLimits)]);
   choice(c.preset,cameras);checkRanges(c,cameraLimits);
   if(c.target&&!Object.hasOwn(s.actors,c.target)&&!s.show.includes(c.target))throw Error('Mất đích máy '+s.id);
   if(c.from&&!Object.hasOwn(s.actors,c.from))throw Error('Mất vai đặt máy '+s.id);
   keys(e.actors||{},Object.keys(s.actors));
   for(const [id,a] of Object.entries(e.actors||{})){
     keys(a,[...lookKeys,'mood','action','shift','flip','action14']);
     if('action14' in a){
       checkAction14(a.action14);
     }
     for(const k of [...lookKeys.filter(k=>!colorKeys.includes(k)),'mood','action'])choice(a[k],presets[k]);
     for(const name of colorKeys)if(name in a&&(typeof a[name]!=='string'||!/^#[0-9a-f]{6}$/i.test(a[name])))throw Error('Sai màu '+name);
     if(a.shift)pos(a.shift);
   }
   keys(e.props||{},s.show);
   for(const d of Object.values(e.props||{})){keys(d,['shift','scale','turn']);if(d.shift)pos(d.shift);if(d.scale!=null)num(d.scale,.2,4);if(d.turn!=null)num(d.turn,-180,180)}
   const unique=new Set();
   for(const d of e.decor||[]){
     keys(d,['id','file','pos','size','turn','material']);
     if(!/^[a-zA-Z0-9_-]{1,40}$/.test(d.id)||unique.has(d.id))throw Error('Mã đồ vật');
     unique.add(d.id);pos(d.pos);num(d.size,.02,20);num(d.turn,-180,180);
     if(d.material)choice(d.material,presets.material);
     if(!/^(?:glb|mrdee\/models|polyhaven\/gltf\/[\w -]+)\/[\w -]+\.(glb|gltf)$/i.test(d.file))throw Error('Tệp mô hình');
   }
   for(const v of e.sounds||[]){
     keys(v,['file','offset','db','event','pan']);
     if(!/^(?:tai-nguyen\/(sfx-foley|mrdee\/sfx)|VIDEO\/[\p{L}0-9_ -]+\/am-thanh\/sfx)\/[\p{L}0-9._ ()-]+\.(wav|mp3|ogg)$/iu.test(v.file))throw Error('Tệp SFX');
     num(v.offset,0,(s.b-s.a-1)/30+.00001);num(v.db,-50,-5);
     if(v.pan!=null)num(v.pan,-1,1);
     if(v.event&&!p.events.some(a=>a.id===v.event&&a.f>=s.a&&a.f<s.b&&!['cut','transition'].includes(a.kind)))throw Error('Sự kiện không thuộc cảnh');
   }
 }
}
export function edited(s,edit){
 const e=visual(edit);
 const next={...s,studio:e};
 for(const k of ['time',...Object.keys(lightLimits),'haze'])if(k in e)next[k]=e[k];
 if(e.density!=null||e.weather==='mist'){
   next.atmosphere='mountain';
   next.density=e.density??.068;
 }
 next.actors=structuredClone(s.actors);
 for(const [id,a] of Object.entries(e.actors||{})){
   const actor=next.actors[id];
   if(a.shift)for(const k of ['pos','to'])if(actor[k])actor[k]=actor[k].map((x,i)=>x+a.shift[i]);
   if(a.flip!=null)actor.flip=a.flip;
 }
 return next;
}
