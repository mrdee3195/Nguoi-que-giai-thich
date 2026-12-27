// Finish a local DRAFT only. Drive, final approval, harvesting and deletion stay manual.
import path from 'node:path';
import fs from 'node:fs';
import {fileURLToPath} from 'node:url';
import {spawnSync} from 'node:child_process';
import {digest,within,readJSON,atomic} from './catalog.mjs';
import {documentOf} from './projects.mjs';
import {scan} from './render-queue.mjs';
import {checkpoint} from './context.mjs';
import {preflight} from '../phien-ban.mjs';
import {useMix} from './audio-check14.mjs';
const root=fileURLToPath(new URL('../../',import.meta.url));
const folder=within(root,process.argv[2]),id=path.relative(root,folder).split(path.sep).join('/');
if(!/^VIDEO\/[^/]+$/.test(id)||documentOf(folder)?.sealed)throw Error('Chỉ xuất bản đang làm trong VIDEO');
const url='http://127.0.0.1/'+encodeURI(id)+'/video.html';
const p=preflight(url,true);
if(!p?.v11||p.demo||!p.ready)throw Error('Cần dự án Studio đã duyệt');
const src=within(folder,'timeline-v9.json'),sha=()=>digest(fs.readFileSync(src)),revision=sha();
// Desktop can start before Windows refreshes PATH after a WinGet installation.
if(process.platform==='win32'&&process.env.LOCALAPPDATA){
 const pkg=path.join(process.env.LOCALAPPDATA,'Microsoft/WinGet/Packages/Gyan.FFmpeg_Microsoft.Winget.Source_8wekyb3d8bbwe');
 if(fs.existsSync(pkg)){
   for(const d of fs.readdirSync(pkg).sort().reverse()){
     if(!/^ffmpeg-[0-9.]+-full_build$/.test(d))continue;
     const bin=path.join(pkg,d,'bin');
     if(['ffmpeg.exe','ffprobe.exe'].every(x=>fs.existsSync(path.join(bin,x)))){
       process.env.PATH+=path.delimiter+bin;break;
     }
   }
 }
}
const scripts=path.join(root,'dong-co/scripts'),frames=within(folder,'_tmp_frames/mrdee');
const stamp=new Date().toISOString().replaceAll(':','-');
const dir=within(folder,'.mrdee/qa/movie-'+stamp);
fs.mkdirSync(dir,{recursive:true});
const log=path.join(dir,'finish.log'),track=path.join(dir,'status.json');
function status(action){
 const record={at:new Date().toISOString(),action,pid:process.pid,revision};
 console.log(action,dir);atomic(track,record);fs.appendFileSync(log,JSON.stringify(record)+'\n');
 checkpoint(folder,action,{output:path.relative(folder,dir)});
}
function run(cmd,args){
 const fd=fs.openSync(log,'a');
 try{
   const result=spawnSync(cmd,args,{cwd:dir,windowsHide:true,stdio:['ignore',fd,fd]});
   if(result.status!==0){
     const file=path.join(dir,'qa/qa-metrics.json');
     const why=fs.existsSync(file)?readJSON(file).blocking.join(' · '):result.error?.message;
     throw Error('Dừng ở '+path.basename(cmd)+' · '+(why||'xem nhật ký')+' · '+log);
   }
 }finally{fs.closeSync(fd)}
}
const py=(name,...args)=>run('python',['-I','-X','utf8',path.join(scripts,name+'.py'),...args]);
if(!process.argv.includes('--existing')){
 status('render');
 // In thẳng ra màn hình để thấy số cảnh sắp dựng lại. Mã 3 nghĩa là dừng chờ anh đồng ý, chưa dựng gì.
 const out=spawnSync(process.execPath,[path.join(root,'dong-co/mrdee/server.mjs'),'export',folder,...process.argv.filter(a=>a==='--dung-lai-het')],{cwd:root,windowsHide:true,stdio:'inherit'});
 if(out.status===3)process.exit(3);
 if(out.status!==0)throw Error('Dừng ở khâu xuất khung · '+path.join(frames,'render.log'));
}
function check(){
 preflight(url,true);
 if(sha()!==revision)throw Error('Nguồn đã đổi khi ghép');
 const proof=readJSON(within(frames,'complete.json'));
 if(proof.frames!==p.frames||JSON.stringify(proof.keys)!==JSON.stringify(p.shots.map(s=>s.cacheKey))||
    scan(p,frames).ranges.length)throw Error('Thiếu khung đã xác nhận');
}
check();
status('mix');
if(!useMix(folder,p,dir))py('tron_am',folder,'--studio-out',dir);
status('captions');
py('phu_de',path.join(folder,'voice'),'sub.ass');
for(const file of ['moc-da-dung.json','sub.ass.json']){
 if(readJSON(path.join(dir,file)).timeline_sha256!==revision)throw Error('Sai phiên bản '+file);
}
if(readJSON(path.join(dir,'sub.ass.json')).ass_sha256!==digest(fs.readFileSync(path.join(dir,'sub.ass'))))throw Error('Sai bản phụ đề');
status('encode');
const fonts=path.join(dir,'fonts'),khoChu=path.join(root,'tai-nguyen/fonts');fs.mkdirSync(fonts);
for(const name of fs.existsSync(khoChu)?fs.readdirSync(khoChu):[]){
 if(!/^[\w.-]+\.(ttf|otf)$/i.test(name))continue;
 const input=within(root,'tai-nguyen/fonts/'+name),ref=path.join(fonts,name);
 try{fs.linkSync(input,ref)}catch{fs.copyFileSync(input,ref,fs.constants.COPYFILE_EXCL)}
}
const name='nhap-v14-'+stamp+'.mp4';
py('phan_canh_v14',folder,name);
const segments=readJSON(path.join(dir,'segments.json'));
if(!segments.streamCopy||segments.revision!==revision||segments.complete!==p.shots.length)throw Error('Thiếu gói cảnh V14');
checkpoint(folder,'segments-ok',{encoded:segments.encoded,reused:segments.reused,review:segments.review});
status('qa');
const args=[name,'qa','--timeline',src,'--strict'];
py('kiem_loi_video',...args);
py('kiem_loi_video',...args,'--verify','qa/qa-metrics.json');
check();
const metrics=readJSON(path.join(dir,'qa/qa-metrics.json'));
if(metrics.blocking.length||metrics.timeline_sha256!==revision)throw Error('Cần kiểm tra báo cáo QA');
fs.copyFileSync(path.join(dir,name),within(folder,name),fs.constants.COPYFILE_EXCL);
fs.unlinkSync(path.join(dir,name));
status('draft-ok');
console.log('MP4',name,metrics.sha256,'· mã hóa',segments.encoded,'· dùng lại',segments.reused);
