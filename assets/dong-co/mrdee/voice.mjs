import fs from 'node:fs';
import {within,digest} from './catalog.mjs';
// A new take must fit the existing word clock; rebuilding timing is a separate review.
export function addVoice(dir,data,plan){
 if(data.toString('ascii',0,4)!=='RIFF'||data.toString('ascii',8,12)!=='WAVE')throw Error('Chọn tệp WAV PCM');
 let rate,bytes;
 for(let i=12;i+8<=data.length;){
   const size=data.readUInt32LE(i+4),kind=data.toString('ascii',i,i+4);
   i+=8;
   if(i+size>data.length)throw Error('WAV thiếu dữ liệu');
   if(kind==='fmt '&&size>=16){
     const channels=data.readUInt16LE(i+2),hz=data.readUInt32LE(i+4),bits=data.readUInt16LE(i+14);
     if(data.readUInt16LE(i)!==1||![1,2].includes(channels)||![16,24,32].includes(bits)||hz<16000||hz>96000)
       throw Error('Dùng WAV PCM 16, 24 hoặc 32 bit, mono hoặc stereo');
     rate=hz*channels*bits/8;
   }
   if(kind==='data')bytes=size;
   i+=size+(size%2);
 }
 if(!rate||!bytes||Math.abs(bytes/rate-plan.frames/30)>.10)throw Error('Giữ đúng nhịp lời và thời lượng '+(plan.frames/30).toFixed(2)+' giây (±0,1 giây)');
 const name='voice/ban-doc/'+digest(data)+'.wav';
 fs.mkdirSync(within(dir,'voice/ban-doc'),{recursive:true});
 if(!fs.existsSync(within(dir,name)))fs.writeFileSync(within(dir,name),data,{flag:'wx'});
 return {file:name};
}
