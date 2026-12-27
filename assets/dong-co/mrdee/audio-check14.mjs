// Production-only sound checks. The signed image timeline never depends on a later sound pass.
import fs from 'node:fs'
import {execFileSync} from 'node:child_process'
import {within,readJSON,digest,atomic} from './catalog.mjs'

export function soundReview(folder,plan){
 const meta=within(folder,'am-thanh/ban-phoi14.json')
 const file=within(folder,'am-thanh/ban-phoi14.wav')
 if(fs.existsSync(meta)||fs.existsSync(file)){
   if(!fs.existsSync(meta)||!fs.existsSync(file))throw Error('Thiếu bản phối riêng hoặc hồ sơ ban-phoi14.json')
   const {timeline_sha256,mix_sha256}=readJSON(meta)
   if(timeline_sha256!==digest(fs.readFileSync(within(folder,'timeline-v9.json')))||mix_sha256!==digest(fs.readFileSync(file)))
     throw Error('Bản phối riêng không khớp timeline hoặc WAV đã duyệt')
   const {streams:[a]}=JSON.parse(execFileSync('ffprobe',['-v','error','-show_streams','-of','json',file],{encoding:'utf8',windowsHide:true}))
   if(!a?.codec_name?.startsWith('pcm_')||a.sample_rate!=='48000'||a.channels!==2||a.time_base!=='1/48000'||Number(a.duration_ts)!==plan.frames*1600)
     throw Error('Bản phối cần PCM stereo 48 kHz khớp từng khung hình')
   return {premix:true,timeline_sha256,mix_sha256,warnings:[]}
 }
 const config=within(folder,'am-thanh/tron-am.json')
 const cfg=fs.existsSync(config)?readJSON(config):{}
 const cues=[...(plan.events??[]),...(plan.sounds11??[])].filter(e=>e.sound?.file)
 const manual=cfg.sfx??[]
 const count=manual.length+cues.length,warnings=[]
 if(!count&&!cfg.ticks?.length)
 {
   warnings.push('Chưa có tiếng động. Kiểm tra hook, tiếp xúc tay với vật và bản phối riêng trước khi xuất.')
 }
 return {premix:false,count,warnings}
}

export function useMix(folder,plan,dir){
 const review=soundReview(folder,plan)
 for(const warning of review.warnings){
    console.warn('V14 · '+warning)
    fs.appendFileSync(within(dir,'finish.log'),warning+'\n')
 }
 if(!review.premix)return false
 const dest=within(dir,'mix.wav')
 fs.copyFileSync(within(folder,'am-thanh/ban-phoi14.wav'),dest,fs.constants.COPYFILE_EXCL)
 if(digest(fs.readFileSync(dest))!==review.mix_sha256)throw Error('Bản phối thay đổi trong lúc xuất')
 atomic(within(dir,'moc-da-dung.json'),{...review,dai_giay:plan.frames/30})
 return true
}
