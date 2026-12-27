// Đo độ liền mạch không gian từ timeline đã lập. Chỉ đọc, không ghi vào tập.
// node dong-co/kiem-khong-gian.mjs VIDEO/<tập> [--chi-tiet]
import fs from 'node:fs';
import path from 'node:path';
import {pathToFileURL} from 'node:url';

const dist=(a,b)=>Math.hypot(...a.map((v,i)=>v-b[i]));
export const NOI=.05; // mét. Dưới mức này coi như máy đi tiếp, không nhảy.

export function measure(shots){
  const joins=[];
  for(let i=1;i<shots.length;i++){
    const p=shots[i-1],q=shots[i],c=p.camera,d=q.camera;
    const eye=dist(c.endEye||c.eye,d.eye),look=dist(c.endLook||c.look,d.look);
    const kind=p.room!==q.room?'đổi phòng':eye<NOI&&look<NOI?'liền máy':'nhảy góc';
    // Vai có mặt ở cả hai phía của một chỗ liền máy phải giữ nguyên, nếu không sẽ bật hình.
    const a=Object.keys(p.actors||{}),b=Object.keys(q.actors||{});
    const pop=kind==='liền máy'?[...a.filter(x=>!b.includes(x)),...b.filter(x=>!a.includes(x))]:[];
    joins.push({from:p.id,to:q.id,kind,eye,look,rooms:[p.room,q.room],pop});
  }
  const time={};
  for(const s of shots)time[s.room]=(time[s.room]||0)+s.b-s.a;
  const total=Object.values(time).reduce((x,y)=>x+y,0);
  const [main,frames]=Object.entries(time).sort((x,y)=>y[1]-x[1])[0];
  const count=k=>joins.filter(j=>j.kind===k).length;
  return {rooms:Object.keys(time).length,main,share:frames/total,joins,
    slides:shots.filter(s=>s.slide14).map(s=>{const c=s.camera,met=dist(c.look,c.endLook);return {id:s.id,giay:(s.b-s.a)/30,met,khung:met/(2*dist(c.endEye,c.endLook)*Math.tan((c.endFov||c.fov||36)*Math.PI/360)*9/16),...s.slide14}}),
    room:count('đổi phòng'),jump:count('nhảy góc'),flow:count('liền máy')};
}

function report(dir,detail){
  const file=path.join(dir,'timeline-v9.json');
  if(!fs.existsSync(file))throw Error('Chưa có '+file+'. Chạy lap-v9.mjs trước.');
  const m=measure(JSON.parse(fs.readFileSync(file,'utf8')).shots),n=m.joins.length;
  console.log(`${path.basename(dir)} · ${m.rooms} phòng · phòng chính "${m.main}" chiếm ${Math.round(m.share*100)}% thời lượng`);
  console.log(`  ${n} chỗ nối · liền máy ${m.flow} · nhảy góc cùng phòng ${m.jump} · đổi phòng ${m.room}`);
  for(const s of m.slides)console.log(`  ${s.id} · trượt ${s.huong} · ${s.giay.toFixed(1)} giây · cách ${s.met.toFixed(1)} m = ${s.khung.toFixed(1)} khung · trôi trung bình ${s.mean}, đỉnh ${s.peak} khung hình mỗi giây`);
  for(const j of m.joins){
    if(j.pop.length)console.log(`  ! ${j.from}→${j.to} liền máy nhưng vai bật hiện hoặc tắt: ${j.pop.join(', ')}`);
    if(detail)console.log(`  ${j.from}→${j.to} · ${j.kind} · ${j.rooms.join(' → ')} · máy ${j.eye.toFixed(2)} m · điểm nhìn ${j.look.toFixed(2)} m`);
  }
}

if(import.meta.url===pathToFileURL(process.argv[1]||'').href){
  const args=process.argv.slice(2),dirs=args.filter(a=>!a.startsWith('--'));
  if(!dirs.length){console.error('Cách dùng: node dong-co/kiem-khong-gian.mjs VIDEO/<tập> [--chi-tiet]');process.exit(1)}
  for(const d of dirs)report(d,args.includes('--chi-tiet'));
}
