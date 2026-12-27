import {suggest} from './sfx-match.js';
import {icon} from './icons.js';
const names={
  '144418':'Máy quét mã', '19778':'Đồng xu rơi','211945':'Văn phòng','214034':'Lật thẻ','219318':'Nhấp chuột liên tiếp',
  '250104':'Máy tính báo','319154':'Lật giấy','347544':'Bấm chuột','413690':'Tiếng bấm','469701':'Rót trà',
  '609250':'Kết nối mạng','683102':'Nước nhỏ giọt','853714':'Đồng xu chạm nhau',
  bao:'Thông báo',bong:'Bóng nảy',cam:'Cầm lên',chuot:'Nhấp chuột',dat:'Đặt vật',giay:'Giấy',gio:'Gió',
  giot:'Giọt nước',lop:'Lớp học',ngoc:'Ngọc',phim:'Bàn phím',phong:'Nền phòng',suoi:'Dòng suối',
  tay:'Chạm tay',tien:'Tiền',ting:'Tiếng ting',vuot:'Vuốt màn hình','dap-tay':'Vỗ tay'
};
const sets=[['Điện tử',/click|mouse|beep|web|^(chuot|phim|bao|ting|vuot)\./],['Thiên nhiên',/water|^(suoi|gio|giot)\./],
 ['Không gian',/office|^(phong|lop)\./],['Chuyển động',/^(co\d|giap\d|tay|dap-tay|bong|cam|dat)\./]];
const songs={'00':'Sáo trúc & đàn tranh','01':'Nu Flute','03':'Senbazuru','05':'Indian Meditations','06':'Ripples','07':'Eastern Thought','09':'River Flute','10':'Healing','11':'Morning'};
const base=file=>file.split('/').pop(),stem=file=>base(file).replace(/\.[^.]+$/,'');
function group(a){return a.category||sets.find(([,exp])=>exp.test(base(a.file)))?.[0]||'Đồ vật'}
function source(a){
 if(a.file.includes('/mrdee/'))return 'Kho cá nhân';
 if(a.file.includes('incompetech'))return 'Kevin MacLeod · CC BY 4.0';
 if(a.file.includes('mixkit'))return 'Mixkit';
 if(a.file.includes('pixabay'))return 'ChineseZenMusic';
 return a.source;
}
// Quiet lead-in measured on the local licensed copies, in seconds.
export function intro(file){
 if(!file?.includes('/nhac-sao-healing/'))return 0;
 return ({'01':1.025,'03':.381,'06':.134,'07':.004,'09':.028,'10':2.341,'11':.005})[base(file).slice(0,2)]||0;
}
export function trackName(file){
 if(!file)return 'Chưa chọn nhạc';
 if(file.includes('/nhac-sao-healing/'))return songs[base(file).slice(0,2)]||stem(file);
 return stem(file).replace(/-[a-f0-9]{16}$/,'');
}
export function soundName(file){
 const id=stem(file);
 if(/^co\d$/.test(id))return 'Cờ bay '+(+id.slice(-1)+1);
 if(/^giap\d$/.test(id))return 'Giáp chuyển động '+(+id.slice(-1)+1);
 return names[id]||names[id.split('_')[0]]||id.replaceAll('_',' ');
}
let solo,active,cat='Tất cả',sfxQuery='',musicQuery='';
export function silence(){
 if(solo){solo.pause();solo.removeAttribute('src');solo.load();solo=null}
 if(active){active.replaceChildren(icon('play'));active.setAttribute('aria-pressed',false);active=null}
}
export function audioControls({ui,node,btn,bank,used,s,mix,sounds,events,makeChange,onMusic,onReset,seek,stamp,insert,toast,stop,safeName,importMusic,mode,words,rolePreview}){
 const wrap=node('div','','audioPane'),music=mode==='Nhạc nền';
 const items=bank.filter(a=>a.group===(music?'music':'sound'));
 function button(id,label,fn){
   const b=btn('',fn);b.className='icon';b.append(icon(id));b.title=label;b.setAttribute('aria-label',label);return b;
 }
 function listen(file,label){
   const b=button('play','Nghe thử '+label,async()=>{
     if(active===b){silence();return}
     stop();silence();
     active=b;b.replaceChildren(icon('pause'));b.setAttribute('aria-pressed',true);
     const audio=solo=new Audio('/'+file);
     if(music)audio.currentTime=intro(file);
     audio.volume=music ? .32 : .48;audio.onended=()=>{if(audio===solo)silence()};
     try{await audio.play()}catch{if(audio===solo){silence();toast('Không đọc được mẫu âm thanh.')}}
   });
   b.classList.add('audition');return b;
 }
 function field(title,value,min,max,step,callback,unit=' dB'){
   const label=node('label','','field'),input=node('input'),out=node('output');
   input.type='range';Object.assign(input,{min,max,step,value});out.textContent=value+unit;
   input.setAttribute('aria-label',title);
   input.oninput=()=>{out.textContent=input.value+unit};
   input.onchange=()=>callback(+input.value);
   label.append(node('span',title),input,out);return label;
 }
 if(music){
   const current=node('div','','currentTrack'),title=node('div','','songTitle');
   const text=node('div');text.append(node('small','Nhạc đang dùng  ·  Toàn tập'),node('b',trackName(mix.file)));
   if(mix.file)title.append(listen(mix.file,trackName(mix.file)));title.append(text);current.append(title);
   if(mix.file)current.append(field('Âm lượng',mix.db,-45,-12,.5,v=>onMusic({...mix,db:v})),
     field('Hạ khi có lời',mix.duck,-16,0,.5,v=>onMusic({...mix,duck:v})));
   const actions=node('div','','row');
   const importer=node('input');importer.type='file';importer.accept='.mp3,.ogg,.wav';importer.hidden=true;
   const pick=btn('Thêm từ máy',()=>importer.click());pick.prepend(icon('plus'));
   importer.onchange=async()=>{
     const file=importer.files[0];if(!file)return;
     pick.disabled=true;
     try{
       if(file.size>48*1024*1024)throw Error('Chọn bài nhỏ hơn 48 MB');
       const url=URL.createObjectURL(file);
       try{
         const test=new Audio();
         await new Promise((ok,fail)=>{test.onloadedmetadata=()=>test.duration>=1&&isFinite(test.duration)?ok():fail(Error('Tệp nhạc quá ngắn'));test.onerror=()=>fail(Error('Không thể đọc bài nhạc'));test.src=url});
       }finally{URL.revokeObjectURL(url)}
       const a=await importMusic(file);musicQuery='';onMusic({...mix,file:a.file});toast('Đã thêm vào kho cá nhân và chọn cho tập này.');
     }catch(err){toast(err.message)}finally{pick.disabled=false;importer.value=''}
   };
   actions.append(pick,btn('Về mặc định',onReset),importer);
   wrap.append(current,actions);
 }else{
   const context=[s.purpose,s.room,...words.filter(w=>w.s*30>=s.a&&w.s*30<s.b).map(w=>w.w),...events.filter(e=>e.f>=s.a&&e.f<s.b).map(e=>e.id)].join(' ');
   const pick=suggest(items,context,used,(s.b-s.a)/30)[0];
   if(pick){
     wrap.append(ui.rack('Gợi ý theo cảnh',pick.seconds+' s'),node('small',pick.when+' · '+pick.name),listen(pick.file,pick.name),btn('Thêm tiếng gợi ý',()=>{silence();insert(pick)}));
   }
   if(sounds.length){
     wrap.append(ui.rack('Đã thêm vào cảnh',sounds.length+' SFX'));
     for(const [i,a] of sounds.entries()){
       const box=node('div','','placed'),row=node('div','','row'),title=node('div','','audioInfo');
       const f=a.event?events.find(v=>v.id===a.event)?.f:s.a+Math.round(a.offset*30);
       title.append(node('b',soundName(a.file)),node('small',stamp(f)+(a.event?' · Theo '+a.event:'')));
       row.append(listen(a.file,soundName(a.file)),title,button('right','Đến điểm phát',()=>{stop();seek(f)}),button('trash','Bỏ SFX',()=>makeChange(e=>e.sounds.splice(i,1))));
       box.append(row,field('Âm lượng',a.db,-50,-5,1,v=>makeChange(e=>e.sounds[i].db=v)));
       const controls=node('div','','row');
       for(const [caption,delta] of [['− 1 khung',-1],['+ 1 khung',1]]){
         const b=btn(caption,()=>makeChange(e=>{const v=e.sounds[i];v.offset=(f+delta-s.a)/30;delete v.event}));
         b.disabled=f+delta<s.a||f+delta>=s.b;controls.append(b);
       }
       const point=btn('Theo vạch phát',()=>makeChange((e,at)=>{const v=e.sounds[i];v.offset=(at-s.a)/30;delete v.event}));
       controls.append(point);box.append(controls);wrap.append(box);
     }
   }
 }
 const list=node('div','','audioList'),tabs=node('div'),hits=node('div');
 function draw(limit=40){
   const q=safeName(music?musicQuery:sfxQuery).trim();list.replaceChildren();
   if(!music)tabs.replaceChildren(ui.filters(['Tất cả',...new Set(items.map(group))],cat,k=>{cat=k;draw()}));
   const subset=items.filter(a=>(music||cat==='Tất cả'||cat===group(a))&&safeName([music?trackName(a.file):soundName(a.file),base(a.file),source(a),a.category,a.when,a.usage].join(' ')).includes(q));
   hits.replaceChildren(ui.rack(music?'Thư viện nhạc':'Thư viện SFX',subset.length+(music?' bài':' âm thanh')));
   if(!subset.length)list.append(node('p','Chưa có kết quả. Thử tìm bằng từ khác.'));
   for(const a of subset.slice(0,limit)){
     const label=music?trackName(a.file):soundName(a.file),current=music&&mix.file===a.file;
     const row=node('div','','audioRow'+(current?' selected':'')),info=node('div','','audioInfo');
     info.append(node('b',label),node('small',music?source(a):a.when?a.seconds+' s · '+a.when:group(a)+' · '+(a.source.startsWith('12-')?'Tập 12':'Foley')));
     info.title=a.when?[a.category,a.tip,a.note,'Đỉnh gốc '+a.peak+' dB, mục tiêu '+a.target+' dB, chỉnh '+a.db+' dB'].filter(Boolean).join('\n'):base(a.file);
     const b=button(current?'done':'plus',(music?'Chọn ':'Thêm ')+label,()=>{silence();if(music)onMusic({...mix,file:a.file});else insert(a)});
     b.classList.add('use');b.disabled=current;
     row.append(listen(a.file,label),info,b);list.append(row);
   }
   if(subset.length>limit)list.append(btn('Xem thêm',()=>draw(limit+40)));
 }
 const search=ui.search(music?'Tìm tên bài, tác giả…':'Tìm tiếng động…',music?musicQuery:sfxQuery,v=>{if(music)musicQuery=v;else sfxQuery=v;draw()});
 wrap.append(search,tabs,hits,list);
 if(music&&words.length){
   wrap.append(ui.rack('Giọng trong tập','Nghe theo vai'));
   for(const role of new Set(words.map(w=>w.role)))wrap.append(btn(role==='narrator'?'Nguyen Vu':role||'Giọng gốc',()=>rolePreview(role)));
 }
 draw();return wrap;
}
