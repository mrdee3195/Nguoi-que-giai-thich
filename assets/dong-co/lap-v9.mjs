// node dong-co/lap-v9.mjs VIDEO/<tap> [--check]
import fs from 'node:fs';
import path from 'node:path';
import {createHash} from 'node:crypto';
import {fileURLToPath} from 'node:url';
import {compileV9,propAt} from './nhip-v9.js';
import {check10} from './nhip-v10.js';
import {policy} from './phien-ban.mjs';
import {mediaFile} from './mrdee/projects.mjs';
import {compile11} from './mrdee/compile.mjs';
import {expand14,check14} from './mrdee/truot14.js';

const root=path.resolve(process.argv[2]),dir=fileURLToPath(new URL('.',import.meta.url));
const read=name=>fs.readFileSync(path.join(root,name),'utf8').replace(/^\uFEFF/,'');
const exists=name=>fs.existsSync(mediaFile(root,name));
const json=name=>JSON.parse(read(name));
const hash=data=>createHash('sha256').update(data).digest('hex');
const fileHash=name=>hash(fs.readFileSync(mediaFile(root,name)));
const src='ke-hoach-v9.json',dest='timeline-v9.json',marks='voice/moc-chu.json';
const plan=expand14(json(src)),words=exists(marks)?json(marks):[];
policy(path.resolve(root,'../..'));
const entry=read('video.html');
const v10=plan.v10!=null;
const mode=v10?'V10':'V9';
if(!entry.includes('dong-co/'+mode.toLowerCase()+'.js')||!entry.includes('await create'+mode+'(')||
   /\bcreateV[68]\s*\(/.test(entry)||(!v10&&entry.includes('createV10('))||(v10&&entry.includes('createV9(')))
  throw Error('Sai mẫu dựng. Cần dùng đúng '+mode+' theo kế hoạch.');
if(Boolean(plan.v11)!==entry.includes('await mount11(api,words)')||(plan.v11&&!v10))throw Error('Sai lớp MrDee V11');
const p=compileV9(plan,words);
// Tập mới phải nói rõ có dùng khớp tay V14 hay không. Tập đã có timeline từ trước giữ cách vẽ cũ.
if(p.v11&&p.khop14===undefined&&!exists(dest))throw Error('Thêm "khop14":1 vào ke-hoach-v9.json để tay không giãn, có nắm tay và máy soi khớp. Chỉ ghi 0 khi anh muốn giữ cách vẽ cũ.');
if(p.v11&&p.khop14===1&&p.dang14===undefined&&!exists(dest))throw Error('Thêm "dang14":1 vào ke-hoach-v9.json để có khuỷu thật, mũi giày hướng ra máy và máy kiểm dáng. Chỉ ghi 0 khi anh muốn giữ cách vẽ cũ.');
if(v10){
 p.performance10=check10(p,words);
 if(words.length){
  const norm=x=>x.normalize('NFC').replace(/[^\p{L}\p{N}]/gu,'').toLowerCase();
  if(norm(words.map(w=>w.w).join(' '))!==norm(read('voice/loi-doc.txt')))
    throw Error('Lời đọc và mốc V10 khác nhau');
 }
}
p.inputs={[src]:fileHash(src)};
for(const name of ['cast.js','canh.js','video.html',marks,'voice/loi-doc.txt',...(v10&&words.length?['voice/voice-sach.wav','voice/thoai.json','voice/doan.json']:[]),...(p.assets??[])]){
  if(exists(name))p.inputs[name]=fileHash(name);
  else if(![marks,'voice/loi-doc.txt'].includes(name))throw Error('Thiếu '+name);
}
const extra=v10?['v10.js','nhip-v10.js','thien-nhien-v10.js']:[];
// Base engine bytes stay identical for untouched V13 shots. compile11 also fingerprints
// the optional performance layer on each shot that actually uses its keyframes.
if(p.v11)extra.push('nhan-vat-chung.js',...['camera','cinema','performance','motion','runtime-core','library','state-core','scene','wardrobe','hair','tailor'].map(k=>'mrdee/'+k+'.js'));
p.engine=hash([...extra,'v9.js','nhip-v9.js','character.js','v8.js','nen.js','dong-co.js'].map(name=>
  hash(fs.readFileSync(path.join(dir,name)))).join(''));
const speech=exists('voice/loi-doc.txt')?read('voice/loi-doc.txt').trim():'';
if(words.length && words.at(-1).e>p.frames/p.fps)throw Error('Thời lượng cắt mất lời đọc');
const story=p.story??{};
if(!story.openings?.[0]||!story.openings?.[1]||story.openings[0]===story.openings[1])
  p.warnings.push('Thử hai cách mở khác nhau');
if(!story.choice||!story.returnImage)p.warnings.push('Ghi lựa chọn khó và hình mở trở lại ở cuối');
if(!story.lesson||!story.sources?.filter(Boolean).length)
  p.warnings.push('Ghi điều người xem mang về và nguồn đã đối chiếu');
const n=speech.split(/\s+/).filter(w=>/[\p{L}\p{N}]/u.test(w)).length;
p.pacing={words:n,seconds:p.frames/p.fps,breakAt:p.times.turn??null};
if(!p.demo&&(p.pacing.seconds<30||p.pacing.seconds>210))p.warnings.push('Xem lại thời lượng ngoài khoảng 0:30–3:30');
const approved=p.approved??{};
p.ready=!p.v10?.excerpt&&!p.demo&&!!speech&&!!words.length&&['script','cast','props','rooms','board'].every(k=>approved[k]===true);
p.review=p.events.filter(e=>e.begin!=null).flatMap(e=>[-3,0,3].map(delta=>({
  label:e.id+(delta>0?'+':'')+delta,frame:Math.max(0,Math.min(p.frames-1,e.f+delta))
})));
if(p.v11)compile11(p,root);
if(/^\s*dep14\(api\);/m.test(entry)){
  if(!/^\s*api\.dep14\.gan\(\);/m.test(entry))throw Error('dep14(api) cần api.dep14.gan() sau mount11, trước truot14(api)');
  // dep14.js nạp three. Chỉ tập dùng dep14 mới cần, dự án V9 mới tạo chưa cài gói vẫn lập được timeline.
  const {check14Dep}=await import('./mrdee/dep14.js');
  check14Dep(p,hash(fs.readFileSync(path.join(dir,'mrdee/dep14.js'))));
}else if(p.dep14||p.shots.some(s=>s.dep))throw Error('Kế hoạch có dep nhưng video.html chưa gọi dep14(api)');
if(p.shots.some(s=>s.truot||s.sangDan)){
  if(!/^\s*truot14\(api\);/m.test(entry))throw Error('Cảnh trượt cần truot14(api) sau mount11 trong video.html');
  check14(p,hash(fs.readFileSync(path.join(dir,'mrdee/truot14.js'))));
}
const prev=exists(dest)?json(dest):null;
const changes=[];
for(const s of p.shots){
  // Only reuse a range if all shared sources and its own dependencies match.
  const initial=s.show.map(id=>propAt(p,id,s.a));
  const deps=Object.fromEntries((s.assets??[]).map(name=>[name,fileHash(name)]));
  const shared={...p.inputs};delete shared[src];
  // Speech timing, not sample bytes, drives Studio poses. Keep full preflight audio checks.
  if(p.v11)delete shared['voice/voice-sach.wav'];
  const relevant=p.events.filter(e=>(e.begin??e.f)-(e.lead??0)<s.b&&
    ((e.end??e.f)+(e.release??0)>=s.a||e.kind==='look'||s.show.includes(e.prop)));
  s.cacheKey=hash(JSON.stringify([p.engine,shared,p.cast,p.props,p.gallops,s,initial,relevant,deps,...(p.v11?[p.v10,p.performance10?.[s.id]]:[])]));
  if(prev?.shots.find(x=>x.id===s.id)?.cacheKey!==s.cacheKey)changes.push([s.id,s.a,s.b-1]);
}
const raw=JSON.stringify(p,null,2)+'\n';
if(process.argv.includes('--check')){
  const saved=prev&&read(dest).replace(/\r\n/g,'\n');
  if(saved!==raw)throw Error('Timeline đã cũ. Chạy lại lap-v9.mjs');
}else fs.writeFileSync(path.join(root,dest),raw);
console.log(JSON.stringify({version:p.v11?11:v10?10:9,ready:p.ready,frames:p.frames,shots:p.shots.length,
  pacing:p.pacing,screen:p.screenSeconds,review:p.review,changedRanges:changes,warnings:p.warnings},null,2));
