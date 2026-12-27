// Read only the small handoff or a slice of the production plan. No media or secrets.
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {catalog,readJSON,within,atomic,digest} from './catalog.mjs';
import {record14} from './report14.mjs';
import {cameras} from './camera.js';
const root=fileURLToPath(new URL('../../',import.meta.url));
const refs={script:'kich-ban-giai-thich',cast:'nhan-vat',props:'dung-hinh',board:'khong-gian-va-may',voice:'am-thanh',render:'xuat-phim',qa:'xuat-phim',mix:'am-thanh',library:'dung-hinh',resume:'dung-hinh'};
const fold=x=>String(x).normalize('NFD').replace(/\p{M}/gu,'').toLowerCase().replaceAll('đ','d');
export function brief(dir,stage='resume',query='',offset=0){
 if(!Object.hasOwn(refs,stage)||!Number.isInteger(offset)||offset<0)throw Error('Giai đoạn: '+Object.keys(refs).join(', '));
 const src=within(dir,'timeline-v9.json'),raw=fs.readFileSync(src),p=JSON.parse(raw);
 const doc=within(dir,'project.mrdee'),sealed=fs.existsSync(doc)&&!!readJSON(doc).sealed;
 const pending=Object.entries(p.approved||{}).filter(([,ok])=>!ok).map(([k])=>k);
 const info={project:path.basename(dir),stage,guide:'references/'+refs[stage]+'.md',revision:digest(raw).slice(0,16),
   shots:p.shots.length,frames:p.frames,approved:p.approved,ready:p.ready,sealed,
   next:sealed?'Tạo bản sao trước khi sửa':pending.length?'Chờ duyệt '+pending.join(', '):p.ready?'Kiểm tra đầu vào và lệnh render của anh':'Kiểm tra lại revision và bảng cảnh',
   warnings:p.warnings?.slice(0,4),review:p.review?.length,sourceBytes:raw.length};
 const norm=fold(query)===query.toLowerCase()?fold:x=>String(x).normalize('NFC').toLowerCase();
 const terms=norm(query).trim().split(/\s+/);
 if(stage==='library'||query||['cast','props','board'].includes(stage)){
   const list=stage==='library'?catalog(root,cameras).map(a=>a.when?[a.id,a.name,a.category,a.when,a.seconds,a.db]:[a.id,a.name]):
     p.shots.map(s=>[s.id,s.a,s.b-1,s.room,s.purpose,s.camera?.angle,Object.keys(s.actors||{}),s.show,s.studio?.action]);
   const rows=list.filter(row=>terms.every(t=>norm(row.flat(2).join(' ')).includes(t)));
   Object.assign(info,{matches:rows.length,offset,rows:rows.slice(offset,offset+12)});
 }
 return info;
}
export function checkpoint(dir,action,stats={}){
 try{
   const file=within(dir,'.mrdee/context/latest.json'),data=brief(dir);
   const previous=fs.existsSync(file)?readJSON(file).history||[]:[];
   atomic(file,{...data,history:[...previous,{at:new Date().toISOString(),revision:data.revision,action,...stats}].slice(-8)});
   record14(dir,action,data.revision,stats);
 }catch(e){console.warn('Không lưu được bản tóm tắt',e.code||'dữ liệu chưa sẵn sàng')}
}
if(path.resolve(process.argv[1]||'.')===fileURLToPath(import.meta.url)){
 const [, ,folder,stage='resume',key='',from='0']=process.argv;
 const dir=within(root,folder),data=brief(dir,stage,key,Number(from));
 const file=within(dir,'.mrdee/context/latest.json');
 if(stage==='resume'&&fs.existsSync(file)){
   const last=readJSON(file);data.stale=last.revision!==data.revision;
   data.history=last.history?.slice(-3);
 }
 console.log(JSON.stringify(data));
}
