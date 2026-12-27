import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {execFileSync,spawn} from 'node:child_process';
import {catalog,files,within,readJSON,digest,atomic,harvest} from './catalog.mjs';
import {sidecar} from './compile.mjs';
import {cameras} from './camera.js';
import {empty} from './state.js';
import {validate} from './sound-state14.js';
import {describe,documentOf,mediaFile,seal,duplicate,originalMovie,verifyMovie} from './projects.mjs';
import {addVoice} from './voice.mjs';
import {archive,cacheRoot} from './clean.mjs';
import {checkpoint} from './context.mjs';
import {summary,track} from './report14.mjs';
import {Queue} from './render-queue.mjs';
const here=path.dirname(fileURLToPath(import.meta.url)),root=path.resolve(here,'../..');
const queue=new Queue(key=>locate(key).file),demo='luu-tam/mrdee-demo',plan='ke-hoach-v9.json',timeline='timeline-v9.json';
const stamp=()=>new Date().toISOString().replaceAll(':','-');
const reader=(folder,name)=>readJSON(within(folder,name));
const stateOf=d=>fs.existsSync(within(d,sidecar))?reader(d,sidecar):empty();
export function compile(folder,check=false){
 try{
   const out=execFileSync(process.execPath,[path.join(root,'dong-co/lap-v9.mjs'),folder,...(check?['--check']:[])],{encoding:'utf8',stdio:'pipe'});
   return JSON.parse(out);
 }catch(e){throw Error(e.stderr?.split('\n').find(line=>line.startsWith('Error:'))||e.stderr?.slice(0,300)||e.message)}
}
function revision(d){
 return digest([sidecar,plan,timeline].map(name=>fs.existsSync(within(d,name))?digest(fs.readFileSync(within(d,name))):'-').join('|'));
}
export function save(folder,data){
 if(documentOf(folder)?.sealed)throw Error('Chỉ sửa trên bản sao');
 if(data.revision!==revision(folder))throw Error('Tập vừa thay đổi ở nơi khác. Mở lại trước khi lưu.');
 if(queue.job?.folder===folder)throw Error('Chờ lượt xuất hiện tại');
 const old=stateOf(folder);
 validate(reader(folder,timeline),data.state);
 const history=within(folder,'.mrdee/history/'+stamp()+'.json');
 atomic(history,old);
 atomic(path.join(folder,sidecar),data.state);
 try{
   const result=compile(folder);
   checkpoint(folder,'save',{changed:result.changedRanges.length});
   return {ready:result.ready,changed:result.changedRanges.length,revision:revision(folder)};
 }catch(e){
   atomic(path.join(folder,sidecar),old);throw e;
 }
}
function episodes(detail=false){
 const choices=files(path.join(root,'VIDEO')).filter(it=>it.isDirectory()).map(it=>'VIDEO/'+it.name).reverse();
 return [...choices,demo].flatMap(id=>{
   try{
     const dir=within(root,id),config=reader(dir,plan);
     if(config.v11?.version!==11)return [];
     if(detail){
       try{return [describe(dir,id,config)]}
       catch(error){return [{id,name:config.title||path.basename(dir),missing:[error.message],error:true}]}
     }
     return [{id,name:id===demo?'Dự án mẫu · 4 cảnh':id.slice(6)}];
   }catch{return []}
 });
}
const mime={'.js':'text/javascript','.html':'text/html','.css':'text/css','.json':'application/json','.gltf':'model/gltf+json','.glb':'model/gltf-binary','.bin':'application/octet-stream','.jpg':'image/jpeg','.jpeg':'image/jpeg','.webp':'image/webp','.png':'image/png','.wav':'audio/wav','.mp3':'audio/mpeg','.ogg':'audio/ogg','.hdr':'application/octet-stream','.txt':'text/plain','.ttf':'font/ttf','.woff2':'font/woff2','.exr':'application/octet-stream'};
function stream(file,type,req,res){
 const size=fs.statSync(file).size;
 let start=0,end=size-1,code=200;
 const headers={'Content-Type':type,'Accept-Ranges':'bytes'};
 const m=req.headers.range?.match(/^bytes=(\d*)-(\d*)$/);
 if(m&&(m[1]||m[2])){
   start=m[1]?Number(m[1]):Math.max(0,size-Number(m[2]));
   end=m[1]&&m[2]?Math.min(end,Number(m[2])):end;
   if(start>end){res.writeHead(416,{'Content-Range':'bytes */'+size});res.end();return}
   code=206;headers['Content-Range']='bytes '+start+'-'+end+'/'+size;
 }
 res.writeHead(code,{...headers,'Content-Length':end-start+1});
 const input=fs.createReadStream(file,{start,end});
 res.once('close',()=>input.destroy());input.on('error',()=>res.destroy()).pipe(res);
}
// Trang so SHA-256 mọi tệp timeline khai, nên JSON của tập chỉ mở khi có tên trong đó.
function declared(dir,name){
 if(!fs.existsSync(within(dir,timeline)))return false;
 const p=reader(dir,timeline);
 return [p.inputs,...(p.shots||[]).map(s=>s.inputs11)].some(o=>o&&Object.hasOwn(o,name));
}
function locate(key){
 const ext=path.extname(key).toLowerCase();
 const shared=/^thu-vien\/sfx\/mrdee-media\/\d\d [\w &-]+\/[\w .()-]+\.mp3$/.test(key)||key==='dong-co/mrdee/giay14/giay.json'||key.startsWith('dong-co/')&&['.js','.css','.png','.jpg','.webp','.woff2'].includes(ext)
  ||['dong-co/mrdee/index.html','dong-co/mrdee/home.html'].includes(key)||key.startsWith('tai-nguyen/')&&!['.js','.html','.txt'].includes(ext)
  ||/^VIDEO\/[^/]+\/am-thanh\/sfx\/[^/]+\.(wav|mp3|ogg)$/.test(key);
 if(!mime[ext]||key.split('/').some(x=>x.startsWith('.'))||key.includes('\\'))throw Error('Đường dẫn');
 if(!shared){
   if(!episodes().some(it=>key.startsWith(it.id+'/')))throw Error('Ngoài dự án Studio');
   const local=key.split('/').slice(2).join('/');
   if(!/^(video\.html|timeline-v9\.json|ke-hoach-v9\.json|voice\/(moc-chu\.json|loi-doc\.txt|voice-sach\.wav|thoai\.json|doan\.json))$/.test(local)&&!['.js','.jpg','.jpeg','.png','.webp','.glb','.gltf','.bin','.mp3','.wav','.ogg'].includes(ext)
     &&!(ext==='.json'&&declared(within(root,key.split('/').slice(0,2).join('/')),local)))throw Error('Tệp không phục vụ');
 }
 const file=shared?within(root,key):mediaFile(within(root,key.split('/').slice(0,2).join('/')),key.split('/').slice(2).join('/'));
 return {file,ext};
}
function serve(key,req,res){
 if(key==='')key='dong-co/mrdee/index.html';
 const {file,ext}=locate(key);
 if(!fs.existsSync(file)||!fs.statSync(file).isFile()){res.writeHead(404);res.end();return}
 if(mime[ext].startsWith('audio/'))return stream(file,mime[ext],req,res);
 // Trang dựng của lượt đang chạy: ghi lại đúng những byte nó nhận, làm nguồn đối chiếu cho lần sửa sau.
 const job=queue.job;
 if(job?.chup&&req.headers['x-mrdee-nguon']===job.key){
   const data=fs.readFileSync(file);job.chup.ghi(key,data);
   res.writeHead(200,{'Content-Type':mime[ext]+(['.txt','.js','.json','.html','.css'].includes(ext)?'; charset=utf-8':''),'Content-Length':data.length});res.end(data);return;
 }
 res.writeHead(200,{'Content-Type':mime[ext]+(['.txt','.js','.json','.html','.css'].includes(ext)?'; charset=utf-8':''),'Content-Length':fs.statSync(file).size});
 fs.createReadStream(file).on('error',()=>res.destroy()).pipe(res);
}
async function readBody(req,max){
 let len=0;const data=[];
 for await(const c of req){len+=c.length;if(len>max)throw Error('Quá lớn');data.push(c)}
 return Buffer.concat(data);
}
export function importTrack(data,filename,rootDir=root){
 const match=filename?.normalize('NFC').match(/^(.{1,180})\.(mp3|wav|ogg)$/iu);
 if(!match||data.length<20)throw Error('Chọn MP3, WAV hoặc OGG');
 const ext=match[2].toLowerCase(),start=data.toString('ascii',0,4);
 if(!({mp3:start.startsWith('ID3')||data[0]===255&&(data[1]&224)===224,
   ogg:start==='OggS',wav:start==='RIFF'&&data.toString('ascii',8,12)==='WAVE'})[ext])throw Error('Sai định dạng tệp nhạc');
 const safe=match[1].replace(/[^\p{L}\p{M}0-9 _()-]/gu,' ').trim().slice(0,64)||'Nhạc riêng';
 const sha=digest(data),base='tai-nguyen/mrdee/music',parent=within(rootDir,base);
 fs.mkdirSync(parent,{recursive:true});
 const old=files(parent).find(f=>f.isFile()&&f.name.endsWith('-'+sha.slice(0,16)+'.'+ext));
 const file=base+'/'+(old?.name||safe+'-'+sha.slice(0,16)+'.'+ext);
 if(!old)fs.writeFileSync(within(rootDir,file),data,{flag:'wx'});
 return {id:'music:'+file,group:'music',name:safe,file,source:'Kho cá nhân'};
}
export function service(){
 return http.createServer(async (req,res)=>{
   const host='127.0.0.1:'+req.socket.localPort,base='http://'+host;
   res.setHeader('Cache-Control','no-store');res.setHeader('X-Content-Type-Options','nosniff');res.setHeader('X-Frame-Options','SAMEORIGIN');
   res.setHeader('Content-Security-Policy',"default-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; media-src 'self' blob:; script-src 'self' 'unsafe-inline'; connect-src 'self' blob: data:; worker-src 'self' blob:; object-src 'none'; base-uri 'none'; frame-ancestors 'self'");
   const json=(data,code=200)=>{res.writeHead(code,{'Content-Type':'application/json; charset=utf-8'});res.end(JSON.stringify(data))};
   try{
     if(req.headers.host!==host||req.headers.origin&&req.headers.origin!==base)return json({error:'Chỉ localhost'},403);
     const url=new URL(req.url,base),key=decodeURIComponent(url.pathname.slice(1)),post=req.method==='POST';
     if(key==='save'&&post){
       queue.accept(req.headers['x-mrdee-job'],url.searchParams.get('name'),await readBody(req,16*1024*1024));return json({ok:true});
     }
     if(post&&(req.headers['x-mrdee']!=='11'||req.headers.origin!==base))return json({error:'Chỉ trong Studio'},403);
     if(!post&&req.method!=='GET')return json({},405);
     if(!key){res.writeHead(302,{Location:'/dong-co/mrdee/'+(url.searchParams.has('id')?'index':'home')+'.html'+url.search});return res.end()}
     if(!key.startsWith('api/')&&!post)return serve(key,req,res);
     if(key==='api/studio'&&!post)return json({product:'MrDee Studio',version:14,layout:'projects'});
     if(key==='api/list'&&!post)return json(episodes(true));
     const id=url.searchParams.get('id');
     if(!episodes().some(it=>it.id===id))throw Error('Tập không hợp lệ');
     const dir=within(root,id),src='/'+id.split('/').map(encodeURIComponent).join('/')+'/video.html';
     if(key==='api/movie'&&!post)return stream(originalMovie(root,dir),'video/mp4',req,res);
     if(key==='api/copy'&&post&&id!==demo){
       const {title}=JSON.parse((await readBody(req,4096)).toString());
       return json(duplicate(root,dir,title,compile));
     }
     const doc=documentOf(dir);
     if(doc?.sealed&&post)throw Error('Đã chốt. Hãy nhân bản để sửa.');
     if(key==='api/voice'&&post&&id!==demo){
       return json(addVoice(dir,await readBody(req,128*1024*1024),reader(dir,timeline)));
     }
     if(key==='api/import-music'&&post){
       const limit=48*1024*1024;
       if(Number(req.headers['content-length'])>limit)throw Error('Nhạc tối đa 48 MB');
       return json(importTrack(await readBody(req,limit),url.searchParams.get('name')));
     }
     const data=post?JSON.parse((await readBody(req,2*1024*1024)).toString()):null;
     if(key==='api/thumbs'){
       const name='.mrdee/cache/thumbs.json',file=within(dir,name);
       const keys=new Set(reader(dir,timeline).shots.map(s=>s.cacheKey));
       const thumbs=fs.existsSync(file)?reader(dir,name):{};
       const bank=Object.fromEntries(Object.entries(thumbs).filter(([k])=>keys.has(k)));
       if(!post)return json(bank);
       if(!keys.has(data.key)||typeof data.jpg!=='string'||data.jpg.length>40000||!/^data:image\/jpeg;base64,\/9j\/[a-z0-9+/=]+$/i.test(data.jpg))throw Error('Sai ảnh nhỏ');
       bank[data.key]=data.jpg;atomic(file,bank);return json({ok:true});
     }
     if(key==='api/open'&&!post){
       if(doc?.sealed)throw Error('Đã chốt. Tạo bản sao để chỉnh sửa.');
       try{compile(dir,true)}catch(error){
         if(!doc||doc.sealed||!error.message.includes('Timeline đã cũ'))throw error;
         compile(dir);
       }
       const bank=catalog(root,cameras);
       const m=reader(dir,'am-thanh/tron-am.json').nhac||{};
       if(m.file?.startsWith('am-thanh/nhac/')&&doc?.media?.[m.file]){
         const file=doc.mediaRoot+'/'+m.file;
         bank.unshift({group:'music',id:'music:'+file,file,name:'Nhạc gốc',source:'Tập đã chốt'});
         m.file='../../'+file;
       }
       const song=bank.find(i=>i.group==='music'&&'../../'+i.file===m.file)||bank.find(i=>i.group==='music'&&i.file.includes('/00-'));
       return json({url:src,sealed:!!doc?.sealed,state:stateOf(dir),revision:revision(dir),catalog:bank,track:song?.file,defaultMix:{file:song?.file,db:m.muc_db??-26,duck:m.ha_duoi_giong_db??-4.5}});
     }
     if(key==='api/save'&&post)return json(save(dir,data));
     if(key==='api/request'&&post){
       const p=reader(dir,timeline);
       if(typeof data.text!=='string'||data.text.length>2000||!p.shots.some(s=>s.id===data.id&&s.a<=data.frame&&s.b>data.frame))throw Error('Kiểm tra cảnh');
       atomic(within(dir,'mrdee-yeu-cau/'+stamp()+'.json'),{shot:data.id,frame:data.frame,text:data.text});
       return json({ok:true});
     }
     if(key==='api/history'&&!post)return json({entries:files(within(dir,'.mrdee/history')).map(f=>f.name).filter(f=>/^[0-9TZ.-]+\.json$/.test(f)).reverse()});
     if(/^api\/history\/[0-9TZ.-]+\.json$/.test(key)&&!post)return json({state:reader(dir,'.mrdee/history/'+path.basename(key))});
     if(key==='api/report'&&!post)return json(summary(dir));
     if(key==='api/render'){
       if(!post)return json(queue.status(dir));
       if(id===demo||revision(dir)!==data.revision)throw Error('Chưa thể xuất phim từ dự án này.');
       if(!queue.job&&reader(dir,timeline).ready)track(dir,'render');
       return json(queue.begin(dir,base+src,data.movie===true,data.preview===true,data.dongY===true));
     }
     json({error:'Không có lệnh'},404)
   }catch(error){if(!res.headersSent)json({error:error.message},400)}
 });
}
function sample(){
 const folder=within(root,demo);
 if(!fs.existsSync(path.join(folder,plan))){
   execFileSync('python',['-I','-X','utf8',path.join(root,'dong-co/scripts/khoi_tao.py'),'video',root,'mrdee-demo','--studio-demo'],{stdio:'inherit'});
 }
 compile(folder);
}
if(path.resolve(process.argv[1]||'.')===fileURLToPath(import.meta.url)){
 const cmd=process.argv[2];
 if(cmd==='export'){
   const folder=within(root,process.argv[3]),id=path.relative(root,folder).split(path.sep).join('/');
   if(!episodes().some(it=>it.id===id)||id===demo)throw Error('Cần tập V11');
   if(documentOf(folder)?.sealed)throw Error('Đã chốt. Hãy nhân bản để sửa.');
   const server=service();
   await new Promise(ok=>server.listen(0,'127.0.0.1',ok));
   try{
     const url='http://127.0.0.1:'+server.address().port+'/'+id.split('/').map(encodeURIComponent).join('/')+'/video.html';
     const r=queue.begin(folder,url,false,process.argv.includes('--preview'),process.argv.includes('--dung-lai-het'));let prev='',n=0;
     const inBao=()=>{while(n<r.bao.length)console.log(r.bao[n++])};
     while(r.running){
       inBao();if(prev!==r.message)console.log(prev=r.message);
       await new Promise(resolve=>setTimeout(resolve,1100));
     }
     inBao();console.log(r.message);
     if(!r.message.startsWith('Đủ '))process.exitCode=r.hoi?3:1;
   }finally{server.close()}
 }else if(['confirm','harvest'].includes(cmd)){
   const folder=within(root,process.argv[3]);
   const config=reader(folder,plan);
   if(!config.v11||config.demo)throw Error('Cần tập V11 đang sản xuất');
   compile(folder,true);
   const p=reader(folder,timeline);
   if(cmd==='confirm'){
     if(!p.studioRevision||!config.approved.board||process.argv[4]!==p.studioRevision)throw Error('Chỉ ghi xác nhận đúng bản đã duyệt');
     config.approved.studio=p.studioRevision;
     atomic(path.join(folder,plan),config);compile(folder);checkpoint(folder,'confirm');
   }else{
     const approved=await verifyMovie(folder,process.argv[4],process.argv[5]);
     console.log('Số mẫu đã lưu',harvest(folder,p));
     if(p.ready)seal(folder,config,approved);
     const out=within(folder,'_tmp_frames/mrdee');
     const packed=approved&&fs.existsSync(out)?archive(cacheRoot(folder),out,p):0;
     checkpoint(folder,'harvest',{packed});
   }
 }else{
   const launch=process.argv.includes('--open'),specified=process.env.MRDEE_PORT;
   const ports=specified?[Number(specified)]:[8771,8772,8773,0];
   const show=url=>{
     console.log('MrDee Studio V14 · '+url);
     if(process.send){
       process.send({url});
       process.on('message',m=>{if(m==='stop')process.exit(0);if(m==='status')process.send({running:!!queue.job})});
       process.on('disconnect',()=>process.exit(0));
     }
     if(launch&&process.platform==='win32')spawn('explorer.exe',[url],{windowsHide:true});
   };
   for(const port of ports){
     const local=service();
     try{
       await new Promise((ok,fail)=>{
         local.once('error',fail);
         local.listen(port,'127.0.0.1',()=>{local.off('error',fail);ok()});
       });
     }catch(e){
       if(e.code!=='EADDRINUSE')throw e;
       const url='http://127.0.0.1:'+port+'/';
       const active=await fetch(url+'api/studio',{redirect:'error',signal:AbortSignal.timeout(700)})
         .then(res=>res.ok?res.json():null).catch(()=>null);
       if(active?.product==='MrDee Studio'&&active.version===14&&active.layout==='projects'){show(url);break}
       if(specified)throw Error('Cổng đã có dịch vụ khác. Đổi MRDEE_PORT.');
       continue;
     }
     try{sample()}catch(e){local.close();throw e}
     show('http://127.0.0.1:'+local.address().port+'/');break;
   }
 }
}
