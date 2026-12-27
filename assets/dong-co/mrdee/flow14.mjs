// One command per task. No approvals, uploads, harvesting or deletions.
import path from 'node:path';
import fs from 'node:fs';
import {fileURLToPath} from 'node:url';
import {spawnSync} from 'node:child_process';
import {within,atomic} from './catalog.mjs';
import {brief,checkpoint} from './context.mjs';
import {summary,track} from './report14.mjs';
import {soundReview} from './audio-check14.mjs';
import {documentOf} from './projects.mjs';
const here=fileURLToPath(new URL('.',import.meta.url)),root=path.resolve(here,'../..');
const dongY=process.argv.includes('--dung-lai-het')?['--dung-lai-het']:[];
const [project,cmd='status',stage='render']=process.argv.slice(2).filter(a=>a!=='--dung-lai-het');
const folder=within(root,project||'.');
if(!/^VIDEO[\\/][^/\\]+$/u.test(path.relative(root,folder))||!fs.existsSync(within(folder,'timeline-v9.json')))throw Error('Cần một dự án Studio trong VIDEO');
const info=brief(folder);
if(cmd==='tieng'){
 const p=JSON.parse(fs.readFileSync(within(folder,'timeline-v9.json'),'utf8'));
 console.log(JSON.stringify(soundReview(folder,p),null,2));
 process.exit(0);
}
if(cmd==='start'||cmd==='report'){
 if(cmd==='start')track(folder,stage);
 checkpoint(folder,cmd,{stage});
}else if(['preview','frames','movie','existing'].includes(cmd)){
 if(!info.ready||documentOf(folder)?.sealed)throw Error('Cần bản làm việc đã duyệt');
 track(folder,stage);checkpoint(folder,'start',{stage});
 const args=['preview','frames'].includes(cmd)?['server.mjs','export',folder,...(cmd==='preview'?['--preview']:[]),...dongY]:['finish.mjs',folder,...(cmd==='existing'?['--existing']:[]),...dongY];
 const job=spawnSync(process.execPath,[path.join(here,args[0]),...args.slice(1)],{cwd:root,windowsHide:true,stdio:'inherit'});
 if(job.status===3)process.exitCode=3; // dừng chờ anh đồng ý dựng lại cả phim, chưa dựng khung nào
 else if(job.status!==0){checkpoint(folder,'error');process.exitCode=1}
}else if(cmd!=='status')throw Error('Chọn tieng, start, status, preview, frames, movie, existing hoặc report');
const result={...info,...summary(folder)};
if(cmd==='report')atomic(within(folder,'.mrdee/context/report14.json'),result);
console.log(JSON.stringify(result));
