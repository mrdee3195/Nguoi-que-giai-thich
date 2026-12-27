// The project decides which historical episodes retain their original renderer.
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {execFileSync} from 'node:child_process';
const dir=fileURLToPath(new URL('.',import.meta.url));
const read=file=>JSON.parse(fs.readFileSync(file,'utf8').replace(/^\uFEFF/,''));
export function policy(root){
  const file=path.join(root,'cau-hinh.json');
  if(!fs.existsSync(file))return {};
  const cfg=read(file);
  if(cfg.dong_co!=='threejs-v9'||cfg.anh_sang!=='v9'||cfg.v9?.engine!=='dong-co/v9.js')
    throw Error('Cấu hình không đồng bộ. Cần threejs-v9, ánh sáng v9 và dong-co/v9.js.');
  return cfg;
}
export function preflight(url,exporting=false,root=path.resolve(dir,'..')){
  const parts=decodeURIComponent(new URL(url).pathname).split('/');
  if(parts[1]!=='VIDEO'||!parts[2]||/[\\:]/.test(parts[2])||parts[2]==='..')
    throw Error('Cần URL /VIDEO/<tập>/video.html');
  const folder=path.join(root,'VIDEO',parts[2]);
  const has=name=>fs.existsSync(path.join(folder,name));
  const cfg=policy(root);
  if(!has('ke-hoach-v9.json')&&!has('timeline-v9.json')&&cfg.v9?.legacy?.includes(parts[2])){
    console.info('Tập lưu trữ, giữ bộ dựng gốc:',parts[2]);
    return null;
  }
  if(parts.slice(3).join('/')!=='video.html'||!has('ke-hoach-v9.json')||!has('timeline-v9.json'))
    throw Error('Tập mới cần mẫu video.html và kế hoạch V9. Không chuyển về bản cũ.');
  execFileSync(process.execPath,[path.join(dir,'lap-v9.mjs'),folder,'--check'],{stdio:['ignore','ignore','inherit']});
  const p=read(path.join(folder,'timeline-v9.json'));
  if(exporting&&!p.ready)throw Error('Chưa đủ duyệt hoặc thiếu mốc giọng thật.');
  console.info(p.v11?'MrDee Studio V11 ·':p.v10?'V10 · ánh sáng V9 + viền V10 ·':'V9 · ánh sáng V9 ·',p.shots.length,'cú máy ·',p.engine.slice(0,12));
  return p;
}
