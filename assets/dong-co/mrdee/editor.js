import {sceneState} from './sound-state14.js';
import {actions as actionList} from './actions14/catalog.js';
import {waterKinds} from './state14.js';
import {recipes,suggest,arrange} from './motion.js';
import {audioControls,silence,trackName,soundName,intro} from './audio-panel.js';
import {icon,decorate} from './icons.js';
import {lookKeys} from './wardrobe.js';
import {changeCostume} from './tailoring.js';
import {panels,modelName} from './panels.js';
import {presets,day} from './library.js';
import {cameras,checkCamera} from './camera.js';
import {empty,edited} from './state.js';
const $=id=>document.getElementById(id),copy=structuredClone;
const node=(name,txt='',cls='')=>{const n=document.createElement(name);n.textContent=txt;n.className=cls;return n};
const btn=(title,fn,on=false)=>{const b=node('button',title);b.onclick=fn;b.setAttribute('aria-pressed',on);return b};
const options=(data,val,fn)=>{
 const sel=node('select');for(const [id,title] of Object.entries(data))sel.add(new Option(title,id));
 sel.value=val;sel.onchange=()=>fn(sel.value);return sel;
};
let project,info,api,p,source,state,stored,revision,frame=0,index=0,tab='Kho đồ',selection='',zoom=1;
let prior=[],future=[],timer,playing=false,listen=false,scope=false,original=false,busy=false,rerun=false,loaded=false;
let wave,voice,clips=[],last=-1,request=0;
const panel=$('panel'),shot=()=>source[index],ed=()=>state.shots[shot().id]||{},who=()=>selection.slice(selection.indexOf(':')+1);
const stamp=f=>(f/30).toFixed(2).replace('.',',')+' s';
const safeName=s=>s.normalize('NFD').replace(/[\u0300-\u036f]/g,'').replaceAll('đ','d').toLowerCase();
function toast(str){$('toast').textContent=str;$('toast').style.display='block';clearTimeout(timer);timer=setTimeout(()=>$('toast').style.display='none',4100)}
window.addEventListener('unhandledrejection',ev=>{toast(ev.reason.message||String(ev.reason))});
window.addEventListener('error',ev=>toast(ev.message));
const ui=panels({node,btn,options,safeName,toast});
decorate();
document.querySelector('.goHome').prepend(icon('folder'));
const playIcon=()=>{ $('play').replaceChildren(icon(playing?'pause':'play',18));$('play').setAttribute('aria-label',playing?'Tạm dừng':'Phát') };
playIcon();
$('full').onclick=()=>{$('full').setAttribute('aria-pressed',document.body.classList.toggle('focus'))};
$('zoom').oninput=()=>{zoom=+$('zoom').value;timeline();$('scroll').scrollLeft=$('cursor').offsetLeft-$('scroll').clientWidth*.4};
async function call(action,data){
 const url='/api/'+action+'?id='+encodeURIComponent(project||'');
 const r=await fetch(url,data===undefined?{cache:'no-store'}:{method:'POST',headers:{'content-type':'application/json','X-MrDee':'11'},body:JSON.stringify(data)});
 const result=await r.json();if(!r.ok)throw Error(result.error);return result;
}
function modal(title,...kids){$('heading').textContent=title;$('body').replaceChildren(...kids);$('pop').showModal()}
$('close').onclick=()=>$('pop').close();
const dirty=()=>!!stored&&stored!==JSON.stringify(state);
window.onbeforeunload=e=>{if(dirty()){e.preventDefault();e.returnValue=''}};
function mark(){
 $('saved').textContent=dirty()?'● Có chỉnh sửa':'✓ Đã lưu';
 $('undo').disabled=!prior.length;$('redo').disabled=!future.length;
 $('save').disabled=!dirty();$('render').disabled=dirty()||!p?.ready;
 $('render').title=dirty()?'Lưu thay đổi trước khi xuất':p?.demo?'Dự án mẫu chỉ để thử':!p?.approved?.board?'Chờ duyệt bảng phân cảnh':!p?.ready?'Chờ duyệt bản chỉnh hoặc dữ liệu đầu vào':'Xuất hình sang thư mục riêng';
}
const snapshot=()=>{prior.push(copy(state));if(prior.length>75)prior.shift();future=[]};
function modify(fn,redraw=true,remember=true){
 stop();if(remember)snapshot();
 const e=state.shots[shot().id]??={};
 if(e.status==='ok')e.status='pending';
 fn(e);original=false;
 refresh(redraw);
}
function refresh(redraw=true){
 mark();$('before').setAttribute('aria-pressed',original);
 if(redraw){targets();controls();timeline();list()}
 redrawScene();
}
async function redrawScene(){
 if(busy){rerun=true;return}
 busy=true;
 try{
  do{
   rerun=false;
   await api.change(original?empty():sceneState(copy(state)));seek(frame,true);
  }while(rerun)
 }catch(e){toast(e.message)}
 finally{busy=false}
}
function restore(stack,other){if(!stack.length)return;stop();other.push(copy(state));state=stack.pop();original=false;refresh()}
$('undo').onclick=()=>restore(prior,future);
$('redo').onclick=()=>restore(future,prior);
$('save').onclick=async()=>{
 stop();const json=JSON.stringify(state);
 const result=await call('save',{revision,state});
 revision=result.revision;stored=json;p.ready=result.ready;mark();
 toast('Đã lưu · '+result.changed+' cảnh cần cập nhật hình'+(result.ready?'':' · Chưa đủ duyệt xuất phim'));
};
$('history').onclick=async()=>{
 const {entries}=await call('history');
 modal('Lịch sử chỉnh sửa',node('p','Chọn một mốc để xem. Bấm Lưu bản chỉnh nếu muốn dùng lại mốc này.'),
 ...entries.map(name=>btn(name.slice(0,19).replace('T',' ')+' UTC',async()=>{
   const res=await call('history/'+name);snapshot();state=res.state;original=false;$('pop').close();refresh();
 })),btn('Trở về bản dựng tự động',()=>{snapshot();state=empty();original=false;$('pop').close();refresh()}))
};
$('before').onclick=()=>{stop();original=!original;refresh(false)};
$('photo').onclick=()=>{const a=node('a');a.download='MrDee-'+shot().id+'-'+frame+'.png';a.href=api.canvas.toDataURL();a.click()};
$('safe').onclick=()=>{$('guides').hidden=!$('guides').hidden;$('safe').setAttribute('aria-pressed',!$('guides').hidden)};
function targets(){
 const target=$('target'),old=selection;
 target.replaceChildren(new Option('Máy quay',''));
 for(const id of Object.keys(shot().actors))target.add(new Option(id,'actor:'+id));
 for(const id of shot().show)target.add(new Option(id,'prop:'+id));
 for(const item of ed().decor||[])target.add(new Option(item.file.split('/').pop(),'extra:'+item.id));
 selection=[...target.options].some(o=>o.value===old)?old:'';
 target.value=selection;
}
function choose(sel){
 selection=sel;$('target').value=sel;
 tab=sel.startsWith('actor:')?'Nhân vật':sel?'Đồ vật':'Máy quay';controls();
}
$('target').onchange=()=>choose($('target').value);
function list(){
 const q=safeName($('find').value);
 $('list').replaceChildren();
 source.forEach((s,i)=>{
  if(!safeName([s.id,s.room,s.purpose,...Object.keys(s.actors)].join(' ')).includes(q))return;
  const b=btn('',()=>{stop();seek(s.a)},false);b.dataset.i=i;b.classList.toggle('on',index===i);
  const img=node('span',String(i+1).padStart(2,'0'),'placeholder');
  if(s.thumb){const pic=new Image();pic.src=s.thumb;img.replaceChildren(pic)}
  const text=node('div'),status=state.shots[s.id]?.status;
  text.append(node('b',(status==='ok'?'✓ ':status==='fix'?'! ':'')+s.purpose),node('small',(i+1)+' · '+stamp(s.b-s.a)));
  b.append(img,text);$('list').append(b)
 })
}
$('find').oninput=list;
function clipCues(){
 const cues=p.events.filter(e=>e.sound&&!e.mrdee).map(e=>({...e.sound,f:e.f,url:sourceURL(e.sound.file)}));
 if(!original)for(const s of source)for(const a of state.shots[s.id]?.sounds||[])cues.push({...a,f:p.events.find(v=>v.id===a.event)?.f??(s.a+Math.round(a.offset*30)),url:'/'+a.file});
 return cues;
}
function timeline(){
 $('zoom').value=zoom;
 const strip=$('strip');strip.replaceChildren();strip.style.width=(100*zoom)+'%';
 const place=(row,f,n,text,i)=>{
   const el=node('div',text,'cell c'+row);el.title=text;el.style.left=f*100/p.frames+'%';el.style.width=Math.max(.01,n*100/p.frames)+'%';
   if(i!=null){el.dataset.i=i;if(source[i].thumb)el.style.setProperty('--image','url('+source[i].thumb+')')}strip.append(el)
 };
 const step=[1,2,5,10,15,30].find(x=>30*x/p.frames*strip.clientWidth>47)||60;
 strip.style.setProperty('--step',step*3000/p.frames+'%');
 for(let f=0;f<p.frames;f+=30*step)place(0,f,step*30,String(f/30));
 source.forEach((s,i)=>{
   const words=api.words.filter(w=>w.s*30>=s.a&&w.s*30<s.b);
   place(1,s.a,s.b-s.a,words.map(w=>w.w).join(' ')||s.purpose);
   place(2,s.a,s.b-s.a,(i+1)+'  '+s.purpose,i);
   place(3,s.a,s.b-s.a,'◆ '+(cameras[state.shots[s.id]?.camera?.preset]||s.camera.angle||'Gốc'));
 });
 for(const a of clipCues())place(4,a.f,Math.max(18,p.frames*.04/zoom),soundName(a.file));
 if(api.words.length){
   let blocks=[];
   for(const w of api.words){
     if(blocks.length&&blocks.at(-1).role===w.role&&w.s-blocks.at(-1).e<.6)blocks.at(-1).e=w.e;
     else blocks.push({...w})
   }
   for(const a of blocks)place(5,a.s*30,(a.e-a.s)*30,state.voice?'Bản đọc riêng':a.role==='narrator'?'Nguyen Vu':a.role||'Giọng gốc');
 }else place(5,0,p.frames,'Chưa thu giọng');
 place(6,0,p.frames,'♫  '+trackName((state.music||info.defaultMix).file));
 const cur=node('div');cur.id='cursor';strip.append(cur);highlight();
}
function highlight(){
 $('cursor').style.left=(100*frame/p.frames)+'%';
 document.querySelectorAll('.c2').forEach(b=>b.classList.toggle('active',+b.dataset.i===index));
}
function rememberThumb(s,c){
 s.thumb=c.toDataURL('image/jpeg',.75);
 const cell=$('strip').querySelector('[data-i="'+source.indexOf(s)+'"]');
 if(cell)cell.style.setProperty('--image','url('+s.thumb+')');
 const grid=node('canvas');grid.width=12;grid.height=20;
 const ctx=grid.getContext('2d');ctx.drawImage(c,0,0,12,20);
 const bytes=ctx.getImageData(0,0,12,20).data;
 s.sample=Array.from({length:240},(_,i)=>.3*bytes[i*4]+.59*bytes[i*4+1]+.11*bytes[i*4+2]);
}
function repeated(){
 const notes=[];
 for(let i=1;i<source.length;i++){
   const a=source[i-1].sample,b=source[i].sample;
   if(!a||!b)continue;
   if(a.reduce((sum,x,j)=>sum+Math.abs(x-b[j]),0)/a.length<8)
     notes.push('Cảnh '+i+' và '+(i+1)+' có hình thu nhỏ rất giống nhau. Rà lại bố cục.');
 }
 return notes;
}
function seek(n,drawn=false){
 frame=Math.max(0,Math.min(p.frames-1,Math.round(n)));
 const i=source.findIndex(s=>s.a<=frame&&s.b>frame);
 if(i!==index){index=i;targets();list();if(tab!=='Kho đồ'&&tab!=='Nhạc nền')controls();$('list').querySelector('.on')?.scrollIntoView({block:'nearest'})}
 api.seek(frame/30);
 const s=shot();if(!s.thumb||drawn){
   const c=node('canvas');c.width=90;c.height=160;c.getContext('2d').drawImage(api.canvas,0,0,90,160);
   rememberThumb(s,c);
   const span=$('list').querySelector('[data-i="'+i+'"] .placeholder');
   if(span){const img=new Image();img.src=s.thumb;span.replaceChildren(img)}
 }
 $('caption').textContent=api.words.find(w=>w.s<=frame/30&&w.e>frame/30)?.w||'';
 $('timer').textContent=stamp(frame)+' / '+stamp(p.frames);
 const warnings=api.inspect();$('warning').textContent=warnings[0]||'';$('warning').title=warnings.join('\n');
 highlight();
 const box=$('scroll'),x=$('cursor').offsetLeft;
 if(x>box.scrollLeft+box.clientWidth||x<box.scrollLeft)box.scrollLeft=Math.max(0,x-box.clientWidth*.2);
 if(playing) {
   if(listen)for(const a of clipCues())if(a.f>last&&a.f<=frame)playSound(a);
 }
 last=frame;
}
function sourceURL(file){return new URL(file,$('view').src).href}
function playSound(a){const audio=new Audio(a.url);audio.volume=Math.min(1,10**((a.db??-14)/20));audio.play().catch(()=>{});clips.push(audio)}
function stop(){silence();playing=false;cancelAnimationFrame(request);playIcon();voice?.pause();wave?.pause();for(const c of clips)c.pause();clips=[]}
$('play').onclick=()=>{
 if(playing)return stop();
 silence();
 if(frame===p.frames-1)seek(0);
 const start=frame,t0=performance.now();last=frame-1;
 playing=true;playIcon();
 if(listen){
   if(api.words.length){const url=sourceURL(!original&&state.voice||'voice/voice-sach.wav');if(voice?.src!==url)voice=new Audio(url);voice.currentTime=frame/30;voice.play().catch(()=>{})}
   const mix=original?info.defaultMix:state.music||info.defaultMix;
   if(mix.file){
     if(wave?.dataset.file!==mix.file){wave?.pause();wave=new Audio('/'+mix.file);wave.dataset.file=mix.file}
     wave.loop=true;
     wave.volume=Math.min(1,10**((mix.db+(api.words.length?mix.duck:0))/20)*2.5);
     const sound=wave,align=()=>{if(sound.duration)sound.currentTime=(frame/30+intro(mix.file))%sound.duration};
     if(sound.readyState)align();else sound.onloadedmetadata=align;
     sound.play().catch(()=>toast('Không phát được nhạc nền.'));
   }
 }
 function tick(){if(!playing)return;const f=start+Math.floor((performance.now()-t0)*.03);if(f!==frame)seek(f);if(frame===p.frames-1)return stop();request=requestAnimationFrame(tick)}
 tick()
};
$('sound').onclick=()=>{stop();listen=!listen;$('sound').setAttribute('aria-pressed',listen)};
$('prev').onclick=()=>{stop();seek(frame-1)};$('next').onclick=()=>{stop();seek(frame+1)};
for(const k of ['plus','minus'])$(k).onclick=()=>{zoom=Math.max(1,Math.min(32,zoom*(k==='plus'?2:.5)));timeline();$('scroll').scrollLeft=$('cursor').offsetLeft-$('scroll').clientWidth*.4};
$('strip').onpointerdown=ev=>{stop();if(ev.target.classList.contains('c6'))switchTab('Nhạc nền');if(ev.target.classList.contains('c4'))switchTab('SFX');$('strip').setPointerCapture(ev.pointerId);scrub(ev)};
function scrub(ev){const rect=$('strip').getBoundingClientRect();seek((ev.clientX-rect.left)/rect.width*p.frames)}
$('strip').onpointermove=ev=>{if(ev.buttons===1&&$('strip').hasPointerCapture(ev.pointerId))scrub(ev)};
const names=['Máy quay','Nhân vật','Đồ vật','Bối cảnh','Kho đồ','Duyệt cảnh','SFX','Nhạc nền'];
const labels={'Máy quay':'Máy quay','Nhân vật':'Nhân vật','Đồ vật':'Đồ vật','Bối cảnh':'Bối cảnh','Kho đồ':'Kho đồ vật','Duyệt cảnh':'Duyệt cảnh','SFX':'Hiệu ứng âm thanh','Nhạc nền':'Nhạc nền'};
let prevTab,prevShot;
function switchTab(k){silence();tab=k;controls()}
function initTabs(){
 for(const k of ['Kho đồ','Nhân vật','Đồ vật','Bối cảnh','Máy quay','SFX','Nhạc nền','Duyệt cảnh']){
   const b=btn('',()=>switchTab(k));b.dataset.tab=k;b.title=labels[k];
   b.append(icon(k,22),node('span',k==='Duyệt cảnh'?'Duyệt':k));$('tabs').append(b);
 }
}
initTabs();
const add=(...items)=>panel.append(...items);
function grid(items,fn,val){
 const box=node('div','','grid');for(const [id,name] of Object.entries(items))box.append(btn(name,()=>fn(id),val===id));return box;
}
function range(name,current,min,max,step,fn){
 const label=node('label','','field'),inp=node('input'),out=node('output',String(current));
 inp.type='range';Object.assign(inp,{min,max,step,value:current});
 inp.oninput=()=>{if(!inp.dataset.edited){snapshot();inp.dataset.edited='1'}out.textContent=inp.value;modify(e=>fn(e,+inp.value),false,false)};
 inp.onchange=()=>{delete inp.dataset.edited;timeline()};
 label.append(node('span',name),inp,out);add(label)
}
const section=t=>add(node('hr'),node('h3',t));
const actorId=()=>selection.startsWith('actor:')?who():Object.keys(shot().actors)[0];
function setActor(id,patch){
 if(!id)return toast('Chọn cảnh có nhân vật.');
 modify(()=>{
   for(const s of scope?source:[shot()]){
     if(!s.actors[id])continue;
     const e=state.shots[s.id]??={};e.actors??={};
     const actor=e.actors[id]??={},changes=changeCostume(p,actor,patch);
     Object.assign(actor,changes);
     for(const k in changes)if(changes[k]===undefined)delete actor[k];
     if(e.status==='ok')e.status='pending';
   }
 });
}
function item(e,type,id){
 if(type==='extra')return e.decor.find(x=>x.id===id);
 const key=type==='actor'?'actors':'props';e[key]??={};return e[key][id]??={};
}
function move(type,id,e,axis,value){
 const obj=item(e,type,id),pos=type==='extra'?obj.pos:(obj.shift??=[0,0,0]);pos[axis]=value;
}
function transform(type,id){
 const d=type==='extra'?ed().decor.find(x=>x.id===id):(type==='actor'?ed().actors:ed().props)?.[id];
 const pos=(type==='extra'?d?.pos:d?.shift)||[0,0,0];
 ['Trái / phải','Cao độ','Xa / gần'].forEach((name,i)=>range(name,pos[i],-5,5,.01,(e,n)=>move(type,id,e,i,n)));
 if(type!=='actor'){
  const k=type==='extra'?'size':'scale';
  range(k==='size'?'Cao (m)':'Tỷ lệ',d?.[k]??1,k==='size'?.02:.2,4,.01,(e,v)=>item(e,type,id)[k]=v);
  range('Xoay (°)',d?.turn||0,-180,180,1,(e,v)=>item(e,type,id).turn=v);
 }
}
function insert(a){
 if(a.recipe){
   if(a.group==='person')return setActor(actorId(),a.recipe);
   const recipe=copy(a.recipe);
   if(a.group==='camera'){
     const s=shot();
     if(recipe.target&&!Object.hasOwn(s.actors,recipe.target)&&!s.show.includes(recipe.target))delete recipe.target;
     if(recipe.from&&!Object.hasOwn(s.actors,recipe.from))delete recipe.from;
     if(recipe.target!==a.recipe.target||recipe.from!==a.recipe.from)toast('Vai cũ vắng mặt. Chọn lại nhân vật hoặc đích máy cho cảnh này.');
     return modify(e=>e.camera=recipe);
   }
   return modify(e=>Object.assign(e,recipe));
 }
 const k=a.group;
 if(k==='model'){
   const id='obj'+crypto.randomUUID().slice(0,8);
   selection='extra:'+id;tab='Đồ vật';
   modify(e=>(e.decor??=[]).push({file:a.file.slice('tai-nguyen/'.length),id,size:.62,turn:0,pos:[0,0,.25]}));return;
 }
 if(k==='sound'){
   const ev=p.events.find(v=>!v.mrdee&&Math.abs(v.f-frame)<=2&&v.f>=shot().a&&v.f<shot().b&&!['cut','transition'].includes(v.kind));
   listen=true;$('sound').setAttribute('aria-pressed',true);
   modify(e=>(e.sounds??=[]).push({file:a.file,offset:(frame-shot().a)/30,db:a.db??-16,...(ev?{event:ev.id}:{})}));
   panel.scrollTop=0;requestAnimationFrame(()=>panel.scrollTop=0);
   toast(ev?'Đã neo theo '+ev.id:'Đã đặt tại vạch phát');return;
 }

 if(k==='camera')return modify(e=>e.camera={preset:a.key});
 if(k==='weather'||k==='room')return modify(e=>e[k]=a.key);
 if(k==='material'){
   if(!selection.startsWith('extra:'))return toast('Chọn vật thêm từ kho trước.');
   return modify(e=>item(e,'extra',who()).material=a.key)
 }
 setActor(actorId(),{[k]:a.key});
}
function audioPanel(){
 const setMusic=mix=>{
   stop();snapshot();original=false;
   if(mix&&['file','db','duck'].some(k=>mix[k]!==info.defaultMix[k]))state.music=mix;
   else delete state.music;
   listen=true;$('sound').setAttribute('aria-pressed',true);
   refresh();
 };
 add(audioControls({ui,node,btn,bank:info.catalog,used:Object.values(state.shots).flatMap(e=>(e.sounds||[]).map(a=>a.file)),s:shot(),mix:state.music||info.defaultMix,sounds:ed().sounds||[],events:p.events,
   makeChange:fn=>modify(e=>fn(e,frame)),onMusic:setMusic,onReset:()=>setMusic(null),seek,stamp,insert,toast,stop,safeName,mode:tab,words:api.words,
   rolePreview:role=>{
     stop();seek(Math.round(30*api.words.find(w=>w.role===role).s));
     listen=true;$('sound').setAttribute('aria-pressed',true);$('play').click();
   },
   importMusic:async file=>{
     const url='/api/import-music?id='+encodeURIComponent(project)+'&name='+encodeURIComponent(file.name);
     const r=await fetch(url,{method:'POST',headers:{'X-MrDee':'11'},body:file});
     const a=await r.json();if(!r.ok)throw Error(a.error);
     if(!info.catalog.some(v=>v.id===a.id))info.catalog.push(a);return a;
   }
 }));
}
function controls(){
 const e=ed(),s=shot(),c=e.camera||{};
 const scroll=panel.scrollTop,same=prevTab===tab&&prevShot===s.id;
 prevTab=tab;prevShot=s.id;
 for(const b of $('tabs').children)b.setAttribute('aria-pressed',b.dataset.tab===tab);
 $('paneName').textContent=labels[tab];
 $('paneHint').textContent=tab==='Kho đồ'?'':tab==='Nhạc nền'?'Toàn tập':'Cảnh '+String(index+1).padStart(2,'0');
 panel.replaceChildren();
 requestAnimationFrame(()=>{if(prevTab===tab&&prevShot===s.id)panel.scrollTop=same?scroll:0});
 if(tab==='Máy quay'||tab==='Bối cảnh'){
   const recipes=info.catalog.filter(a=>a.recipe&&a.group===(tab==='Máy quay'?'camera':'room'));
   if(recipes.length)add(options({'':'Mẫu đã lưu từ các tập',...Object.fromEntries(recipes.map(a=>[a.id,a.name+' · '+a.source]))},'',v=>{if(v)insert(recipes.find(a=>a.id===v))}));
 }
 const chooseActor=Object.fromEntries(Object.keys(s.actors).map(k=>[k,k]));
 if(tab===names[0]){
   const proposed=suggest(p,s,index?suggest(p,source[index-1]):null);
   const use=key=>{
     try{
       const next=arrange(p,s,copy(ed()),key);
       modify(edit=>{edit.camera=next.camera;if(next.actors)edit.actors=next.actors});
     }catch(err){toast(err.message)}
   };
   add(node('h3','Mẫu dựng'),btn('Gợi ý · '+recipes[proposed][0],()=>use(proposed)),
     options({'':'Chọn máy và động tác',...Object.fromEntries(Object.entries(recipes).map(([k,[name]])=>[k,name]))},'',v=>{if(v)use(v)}));
   const update=(k,v)=>modify(e=>{e.camera??={};if(v)e.camera[k]=v;else delete e.camera[k]});
   add(node('h3','Điểm nhìn'),options({'':'Theo bản dựng',...chooseActor,...Object.fromEntries(s.show.map(id=>[id,id]))},c.target||'',v=>update('target',v)));
   if(['pov','shoulder'].includes(c.preset))add(options({'':'Đặt máy tự do',...chooseActor},c.from||'',v=>update('from',v)));
   add(options({'':'Chuyển động gốc',...cameras},c.preset||'',v=>update('preset',v)));
   add(grid({eyes:'Mắt',reaction:'Cận mặt',slow:'Bán thân',reveal:'Toàn thân',wide:'Toàn cảnh',hold:'Giữ máy'},v=>modify(e=>e.camera={preset:v,...(c.target?{target:c.target}:{})}),c.preset));
   for(const [k,n,base,min,max,inc] of [['fov','Góc nhìn (°)',s.camera.fov??36,16,85,1],['distance','Khoảng cách',1,.2,4,.05],['yaw','Xoay (°)',0,-180,180,1],['height','Nâng (m)',0,-4,6,.05],['roll','Nghiêng (°)',0,-40,40,1],['speed','Tốc độ',1,.1,5,.1],...(c.preset==='rack'?[['nearFocus','Nét đầu',1,.1,20,.1],['farFocus','Nét cuối',3,.1,20,.1]]:[['focus','Nét (0 tắt)',0,0,20,.1]])])
     range(n,c[k]??base,min,max,inc,(e,val)=>(e.camera??={})[k]=val);
   add(btn(c.linear?'Tốc độ đều':'Tăng giảm tốc mềm',()=>update('linear',!c.linear)),btn('Khôi phục máy gốc',()=>modify(e=>delete e.camera)));
 }else if(tab===names[1]){
   const id=actorId();if(!id)return add(node('p','Cảnh này không có nhân vật.'));
   const a=e.actors?.[id]||{};
   const selectActor=options(chooseActor,id,i=>choose('actor:'+i));
   selectActor.setAttribute('aria-label','Nhân vật');
   const row=node('div','','row people');row.append(selectActor);add(row);
   const scopeButton=btn(scope?'Cả phim':'Chỉ cảnh này',()=>{scope=!scope;controls()},scope);
   row.append(scopeButton);
   add(ui.wardrobe(api,id,a,patch=>setActor(id,patch),info.catalog));
   add(node('h3','Biểu cảm và hành động'));
   add(options(presets.mood,a.mood||'original',v=>setActor(id,{mood:v})),options(presets.action,a.action||'original',v=>setActor(id,{action:v})),btn('Đảo hướng',()=>setActor(id,{flip:!(a.flip??s.actors[id].flip)})));
   if(api.actions14){
     const v=a.action14;
     const update=patch=>setActor(id,{action14:{...v,...patch}});
     add(node('h3','Kho động tác V14'),options({'':'Dùng diễn xuất gốc',...Object.fromEntries(Object.entries(actionList).sort().map(([code,title])=>[code,code+' · '+title]))},v?.code||'',code=>code?update({code}):setActor(id,{action14:undefined})));
     if(v){
       add(options({'0.5':'Chậm ×0,5','1':'Nhịp gốc','1.5':'Nhanh ×1,5','2':'Nhanh ×2'},String(v.speed??1),speed=>update({speed:Number(speed)})),
         btn('Lặp lại',()=>update({loop:!v.loop}),!!v.loop),
         btn('Vẽ đạo cụ',()=>update({props:v.props===false}),v.props!==false));
       const start=node('input');start.type='number';start.min=0;start.max=3600;start.step=.1;start.value=v.start||0;
       start.onchange=()=>{if(start.checkValidity())update({start:Number(start.value)})};
       add(node('span','Bắt đầu sau (giây)'),start);
     }
   }
   transform('actor',id);
 }else if(tab===names[2]){
   const id=who(),type=selection.split(':')[0];
   add(btn('＋ Thêm từ kho đồ vật',()=>switchTab('Kho đồ')));
   for(const event of p.events.filter(v=>v.f>=s.a&&v.f<s.b&&['pickup','place'].includes(v.kind))){
     const cue=info.catalog.find(a=>a.group==='sound'&&a.file.endsWith(event.kind==='place'?'/dat.wav':'/cam.wav'));
     if(cue)add(btn('♪ '+cue.name+' · '+event.prop+' · '+stamp(event.f),()=>{
       stop();seek(event.f);tab='SFX';insert(cue)
     }));
   }
   const all=[...s.show.map(i=>['prop:'+i,i]),...(e.decor||[]).map(d=>['extra:'+d.id,modelName(info.catalog.find(a=>a.file==='tai-nguyen/'+d.file)||{name:d.id,file:d.file})])];
   if(all.length){
     add(node('h3','Vật trong cảnh'));
     const tiles=node('div','','tiles');
     for(const [key,label] of all){
       const b=btn('',()=>choose(key),selection===key);b.className='tile';
       const art=node('span','','art');
       if(key.startsWith('extra:')){
         const f=e.decor.find(d=>key==='extra:'+d.id).file;
         api.thumbnail(f).then(src=>{const img=new Image();img.src=src;art.append(img)}).catch(()=>art.append(icon('Kho đồ',32)));
       }else api.thumbnail(key).then(src=>{const img=new Image();img.src=src;art.append(img)}).catch(()=>art.append(icon('Kho đồ',32)));
       b.append(art,node('span',label,'tileName'));tiles.append(b);
     }
     add(tiles);
   }else add(node('p','Chọn một mô hình trong kho để đặt vào cảnh này.'));
   if(['prop','extra'].includes(type)){
    section('Vị trí và kích thước');transform(type,id);
    if(type==='extra'){
     const prop=e.decor.find(o=>o.id===id);
     add(options({'':'Chất liệu gốc',...presets.material},prop.material||'',v=>modify(e=>item(e,type,id).material=v)),btn('Bỏ vật khỏi cảnh',()=>modify(e=>e.decor=e.decor.filter(o=>o.id!==id))));
    }else add(btn('Trả vật về đúng điểm cầm gốc',()=>modify(e=>{if(e.props)delete e.props[id]})));
   }
   add(node('p','Chọn trên khung và kéo để đổi vị trí. Giữ Shift khi kéo dọc để đổi chiều sâu. Kiểm lại điểm chạm khi thay kích thước.'));
 }else if(tab===names[3]){
   add(node('h3','Thời điểm'),grid(day,v=>modify(e=>e.time=v),e.time||s.time));
   if(api.water14){
     section('Mặt nước · V14');
     const w=e.water14;
     add(grid(waterKinds,kind=>modify(v=>v.water14={pos:[0,.025,0],turn:0,size:1,speed:1,...v.water14,kind}),w?.kind));
     if(w){
       range('Tốc độ',w.speed,.2,2,.05,(v,n)=>v.water14.speed=n);
       range('Kích thước',w.size,.1,6,.05,(v,n)=>v.water14.size=n);
       range('Hướng dòng',w.turn,-180,180,1,(v,n)=>v.water14.turn=n);
       ['Ngang','Độ cao','Chiều sâu'].forEach((label,i)=>range(label,w.pos[i],-6,6,i===1?.005:.025,(v,n)=>v.water14.pos[i]=n));
       add(btn('Bỏ mặt nước',()=>modify(v=>delete v.water14)));
     }
   }
   section('Môi trường');
   add(options(presets.room,e.room||'original',v=>modify(e=>e.room=v)),options(presets.weather,e.weather||'clear',v=>modify(e=>e.weather=v)));
   for(const [k,n,def,max,step] of [['wind','Gió',.35,2,.05],['density','Sương',0,.18,.002],['glow','Đèn hắt',.48,6,.05],['rim','Đèn viền',.42,5,.05]])range(n,e[k]??s[k]??def,0,max,step,(e,val)=>e[k]=val);
   add(btn('Đổi hướng sáng',()=>modify(e=>e.side=(e.side??s.side??1)<0?1:-1)));
 }else if(tab===names[4]){
   add(ui.shelf(api,info.catalog,insert));
 }else if(tab==='SFX'||tab==='Nhạc nền'){
   if(tab==='Nhạc nền'&&!p.demo){
     const choose=node('input');choose.type='file';choose.accept='.wav';choose.hidden=true;
     choose.onchange=async()=>{
       const file=choose.files[0];if(!file)return;
       if(file.size>128*1024*1024)return toast('WAV tối đa 128 MB');
       const res=await fetch('/api/voice?id='+encodeURIComponent(project),{method:'POST',headers:{'X-MrDee':'11'},body:file});
       const data=await res.json();if(!res.ok)return toast(data.error);
       modify(()=>state.voice=data.file);toast('Đã đổi bản đọc. Nghe lại để kiểm tra khớp lời.');
     };
     const pick=btn(state.voice?'Thay bản đọc WAV':'Đổi giọng đọc',()=>choose.click());
     add(choose,pick,node('p',(state.voice?'Bản đọc riêng':'Giọng gốc')+' · WAV cùng nhịp lời, '+(p.frames/30).toFixed(2)+' giây.'));
     if(state.voice)add(btn('Dùng lại giọng gốc',()=>modify(()=>delete state.voice)));
   }
   audioPanel();
 }else{
   add(node('h3','Ghi chú · '+s.id),grid({ok:'Đạt',fix:'Cần sửa'},v=>modify(e=>e.status=v),e.status));
   const note=node('textarea');note.placeholder='Điểm cần chỉnh ở cảnh này';note.value=e.note||'';note.maxLength=500;note.onchange=()=>modify(e=>e.note=note.value,false);
   add(note,node('p','Đánh dấu tại đây để bàn giao. Quyền chốt bảng phân cảnh vẫn thuộc về anh.'));
   section('Lệnh sửa nhanh');
   const task=node('textarea');task.placeholder='Cận mặt, buổi chiều, tăng gió';task.rows=2;
   add(task,btn('Áp dụng lệnh có sẵn',()=>command(task.value)),btn('Ghi yêu cầu cho trợ lý',async()=>{
     if(!task.value.trim())return;await call('request',{id:s.id,frame,text:task.value});toast('Đã ghi yêu cầu cục bộ để trợ lý xử lý khi tiếp tục.')
   }),node('p','Lệnh nhanh chạy tại máy. Yêu cầu tự do được lưu vào thư mục tập, không gửi dịch vụ ngoài.'));
   add(btn('Hoàn tác toàn bộ chỉnh sửa cảnh',()=>modify(()=>delete state.shots[s.id])));
   const notes=checkCamera({...p,shots:source.map(s=>edited(s,state.shots[s.id]||{}))});
   for(const m of [...new Set([...notes,...repeated(),...p.warnings])])add(node('p',m));
 }
}
function command(text){
 const q=safeName(text),cmd={};
 for(const [k,n] of Object.entries({...day,sunset:'buổi chiều',night:'ban đêm'}))if(q.includes(safeName(n)))cmd.time=k;
 if(q.includes('hoang hon'))cmd.time='sunset';
 if(q.includes('tang gio'))cmd.wind=1.3;
 if(q.includes('giam gio'))cmd.wind=.15;
 if(q.includes('het gio'))cmd.wind=0;
 for(const [k,n] of Object.entries(presets.weather))if(q.includes(safeName(n)))cmd.weather=k;
 for(const [k,n] of Object.entries(cameras))if(q.includes(safeName(n)))cmd.camera={preset:k};
 if(q.includes('can mat'))cmd.camera={preset:'reaction'};
 if(q.includes('dung may')||q.includes('giu may')||q.includes('may tinh'))cmd.camera={preset:'hold'};
 if(!Object.keys(cmd).length)return toast('Chưa nhận ra lệnh. Có thể ghi yêu cầu cho trợ lý.');
 modify(e=>Object.assign(e,cmd));
}
let drag;
$('touch').onpointerdown=ev=>{
 if(!api||original)return;
 stop();
 const el=$('touch'),r=el.getBoundingClientRect();
 const hit=api.pick((ev.clientX-r.x)/r.width,(ev.clientY-r.y)/r.height);
 if(!hit){choose('');return}
 choose(hit.type+':'+hit.id);
 const o=item(copy(ed()),hit.type,hit.id);
 drag={...hit,x:ev.clientX,y:ev.clientY,orig:copy(o.pos||o.shift||[0,0,0]),unit:2*hit.d*Math.tan((ed().camera?.fov||shot().camera.fov||36)*Math.PI/360)/r.height};
 el.setPointerCapture(ev.pointerId);
};
$('touch').onpointermove=ev=>{
 if(!drag||ev.buttons!==1)return;
 const {type,id,x,y,orig,unit}=drag;
 if(!drag.saved){if(Math.hypot(ev.clientX-x,ev.clientY-y)<3)return;snapshot();drag.saved=true}
 modify(e=>{
  move(type,id,e,0,+(orig[0]+(ev.clientX-x)*unit).toFixed(3));
  const k=ev.shiftKey?2:1;
  move(type,id,e,k,+(orig[k]-(ev.clientY-y)*unit).toFixed(3));
 },false,false)
};
$('touch').onlostpointercapture=()=>{drag=null;controls()};
$('check').onclick=async()=>{
 stop();const at=frame,lines=[];
 const times=[...new Set([shot().a,Math.floor((shot().a+shot().b-1)/2),shot().b-1,...p.review.map(k=>k.frame).filter(f=>f>=shot().a&&f<shot().b)])].sort((a,b)=>a-b);
 modal('Đầu · giữa · cuối và điểm chạm',node('p','Bấm vào ảnh để đến đúng thời điểm. Cảnh báo hình học cần đối chiếu bằng mắt.'));
 for(const f of times){
   api.seek(f/30);const b=btn('',()=>{$('pop').close();seek(f)}),img=new Image();img.width=125;img.src=api.canvas.toDataURL('image/jpeg',.82);b.append(img,node('div',stamp(f)));$('body').append(b);
   for(const a of api.inspect())lines.push(stamp(f)+' · '+a);
   await new Promise(r=>requestAnimationFrame(r));
 }
 $('body').append(node('p',lines.join(' • ')||'Không có cảnh báo hình học tại các mốc này.'));seek(at)
};
let renderView=0;
async function rendering(){
 const view=++renderView;
 const status=node('p'),details=node('div','','stats14');
 const preview=btn('Rà chuyển động',()=>run({preview:true})),frames=btn('Xuất khung hình',()=>run({})),movie=btn('Xuất MP4 và kiểm tra',()=>run({movie:true}));
 const buttons=[preview,frames,movie];
 const lock=flag=>buttons.forEach(b=>b.disabled=flag);
 async function show(r){
   if(view!==renderView||!$('pop').open)return;
   status.textContent=r.message||'Sẵn sàng';lock(r.running);
   const report=await call('report'),s=report.segments,u=report.tokens,mo=report.motion;
   const stat=(label,value)=>{const el=node('div');el.append(node('small',label),node('b',value));return el};
   details.replaceChildren(
     stat('Rà chuyển động',mo?mo.checked+' / '+mo.total:'Chưa chạy'),
     stat('Mã hóa',s?s.encoded+' cảnh':'—'),stat('Dùng lại',s?s.reused+' cảnh':'—'),
     stat('Token đã đo',u?u.total_tokens.toLocaleString('vi-VN'):'Chưa có số liệu'));
   if(u)details.append(node('small',report.measuredTurns+' lượt · '+u.outsideCache.toLocaleString('vi-VN')+' token ngoài cache'));
   const ids=[...new Set([...(mo?.blocked||[]),...(s?.review||[])])];
   if(ids.length)details.append(node('small','Cần xem · '+ids.join(', ')));
   for(const line of r.bao||[])details.append(node('small',line));
   if(r.hoi&&!r.running)details.append(btn('Đồng ý dựng lại '+r.hoi.canh+' cảnh',()=>run({movie:r.hoi.movie===true,dongY:true})));
   if(r.running)setTimeout(()=>call('render').then(show).catch(fail),1600);
 }
 function fail(e){lock(false);status.textContent=e.message}
 async function run(args){try{lock(true);await show(await call('render',{revision,...args}))}catch(e){fail(e)}}
 modal('Xuất bản dựng V14',node('p','Giữ 1080 × 1920 · 30 fps. Kiểm từng cảnh, chỉ mã hóa lại phần thay đổi và kiểm tra toàn bộ MP4.'),details,status,...buttons);
 lock(true);await call('render').then(show).catch(fail);
}
$('render').onclick=rendering;
window.onkeydown=ev=>{
 if(ev.key==='Escape'&&document.body.classList.contains('focus')&&!$('pop').open)$('full').click();
 if(!loaded||$('pop').open||/INPUT|TEXTAREA|SELECT/.test(ev.target.tagName))return;
 const key=ev.key.toLowerCase();
 const id=ev.ctrlKey?{z:'undo',y:'redo',s:'save'}[key]:{arrowleft:'prev',arrowright:'next',' ':'play'}[key];
 if(id){ev.preventDefault();$(id).click()}
};
async function start(){
 const all=await call('list');
 project=new URLSearchParams(location.search).get('id');
 if(project&&!all.some(x=>x.id===project&&!x.error&&!x.sealed))throw Error('Dự án đã chốt hoặc không có trên máy. Về Dự án để nhân bản.');
 if(!project)project=all.find(x=>!x.error&&!x.sealed)?.id;
 if(!project)throw Error('Chưa có dự án chỉnh sửa.');
 for(const item of all)if(!item.error&&!item.sealed) $('episodes').add(new Option((item.chapter?'Tập '+item.chapter+' · ':'')+item.name,item.id));
 $('episodes').value=project;
 $('episodes').onchange=()=>location.search='?id='+encodeURIComponent($('episodes').value);
 info=await call('open');
 if(!info.defaultMix)throw Error('Máy chủ đang chạy bản cũ. Mở lại bằng MrDee Studio.cmd.');
 state=info.state;stored=JSON.stringify(state);revision=info.revision;
 const proxy=new URLSearchParams(location.search).has('proxy');
 $('proxy').setAttribute('aria-pressed',String(proxy));
 $('photo').title=proxy?'Lưu ảnh xem nhanh 540 × 960':'Lưu ảnh 1080 × 1920';
 $('proxy').onclick=()=>{
   if(dirty()||busy)return toast('Lưu thay đổi trước khi đổi độ phân giải');
   const url=new URL(location.href);url.searchParams.set('id',project);
   if(proxy)url.searchParams.delete('proxy');else url.searchParams.set('proxy','1');
   location.href=url.href;
 };
 const view=$('view');view.src=info.url+'?quality='+(proxy?'proxy':'preview');
 await new Promise((resolve,reject)=>{
  let attempts=0;
  const handle=setInterval(()=>{
   if(view.contentWindow?.mrdee&&view.contentDocument.title==='ready'){clearInterval(handle);resolve()}
   else if(view.contentDocument?.title.startsWith('error:')||++attempts>650){clearInterval(handle);reject(Error(view.contentDocument?.title||'Không mở được cảnh'))}
  },150)
 });
 view.contentDocument.documentElement.style.overflow='hidden';
 view.contentDocument.body.style.overflow='hidden';
 api=view.contentWindow.mrdee;
 zoom=Math.max(1,Math.min(24,Math.ceil(api.plan.frames/600)));
 Object.assign(api.canvas.style,{width:'100vw',height:'100vh'});
 p=api.plan;source=api.base;
 $('total').textContent=p.shots.length+' cảnh';
 $('meta').textContent=stamp(p.frames)+' · 30 fps'+(p.demo?' · Dự án mẫu':'');
 $('loading').hidden=true;
 if(location.hash==='#mau-vai')tab='Nhân vật';
 targets();controls();list();timeline();mark();seek(0);loaded=true;
 // Thumbnails are disposable. Never cache unsaved or A/B frames.
 const boot=revision;
 const cache=await call('thumbs').catch(()=>({}));
 if(boot!==revision||dirty()||original)return;
 for(const s of source)if(!s.thumb&&cache[s.cacheKey])s.thumb=cache[s.cacheKey];
 list();timeline();
 for(let i=1;i<source.length;i++){
   await new Promise(r=>setTimeout(r,90));
   if(playing||busy||dirty()||original||boot!==revision||$('pop').open)break;
   if(source[i].thumb)continue;
   const c=node('canvas');c.width=90;c.height=160;
   api.seek(source[i].a/30);c.getContext('2d').drawImage(api.canvas,0,0,90,160);
   rememberThumb(source[i],c);api.seek(frame/30);list();
   void call('thumbs',{key:source[i].cacheKey,jpg:source[i].thumb}).catch(()=>{});
 }
}
start().catch(e=>{$('loading').textContent=e.message;console.error(e)});
