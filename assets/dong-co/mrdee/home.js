import {icon} from './icons.js';
const $=id=>document.getElementById(id);
const el=(tag,text='',cls='')=>{const e=document.createElement(tag);e.textContent=text;if(cls)e.className=cls;return e};
function button(label,symbol,action,cls=''){
 const b=el('button',label,cls);
 b.prepend(icon(symbol));b.onclick=action;b.title=label;return b;
}
const normalize=s=>s.toLowerCase().normalize('NFD').replace(/\p{M}/gu,'').replaceAll('đ','d');
const label=p=>(p.chapter?'Tập '+p.chapter+' · ':'')+p.name;
const open=p=>{location.href='/?id='+encodeURIComponent(p.id)};
const url=(p,key)=>'/api/'+key+'?id='+encodeURIComponent(p.id);
const duration=frames=>[Math.floor(frames/1800),Math.floor(frames/30)%60].map(n=>String(n).padStart(2,'0')).join(':');
const message=s=>$('message').textContent=s;
function modal(name,...kids){
 $('heading').textContent=name;$('body').replaceChildren(...kids);$('dialog').showModal();
}
$('dialog').onclose=()=>{$('body').replaceChildren()};
$('close').onclick=()=>$('dialog').close();
function watch(p){
 const video=el('video');video.controls=true;video.autoplay=true;video.src=url(p,'movie');video.setAttribute('playsinline','');
 video.onerror=()=>{$('body').replaceChildren(el('p','Không đọc được bản chốt. Kiểm tra tệp MP4 trên máy.'))};
 modal(label(p)+' · Bản chốt',video);
}
function clone(p){
 const field=el('input'),form=el('form'),hint=el('p','Bản sao giữ các chỉnh sửa đã lưu và dùng chung tệp nguồn.');
 field.value=p.name+' · Bản sao';field.maxLength=90;field.required=true;field.setAttribute('aria-label','Tên bản sao');
 const submit=el('button','Tạo và mở bản sao','primary');
 form.append(field,hint,submit);
 form.onsubmit=async e=>{
   e.preventDefault();submit.disabled=true;
   try{
     const r=await fetch(url(p,'copy'),{method:'POST',body:JSON.stringify({title:field.value}),headers:{'X-MrDee':'11'}});
     const result=await r.json();if(!r.ok)throw Error(result.error);
     open(result);
   }catch(err){hint.textContent=err.message;submit.disabled=false}
 };
 modal('Nhân bản dự án',form);field.select();
}
function card(p){
 const article=el('article'),cover=el('div','','cover'),body=el('div','','info');
 article.dataset.id=p.id;
 const edit=()=>p.sealed?clone(p):open(p);
 if(p.cover){
   const src='/'+p.id.split('/').map(encodeURIComponent).join('/')+'/bia-studio.jpg';
   const backdrop=el('img','','blur');backdrop.alt='';backdrop.src=src;
   const front=el('img','','still');front.alt='';front.src=src;cover.append(backdrop,front);
 }else cover.append(icon('Máy quay',56));
 const stats=el('div','','stats');
 stats.append(el('span',duration(p.frames),'duration'),el('span',p.shots+' cảnh'),el('span','9:16'));
 const sticker=el('span',p.chapter?'TẬP '+String(p.chapter).padStart(2,'0'):'V'+p.source,'number');
 const status=el('span',p.copy?'Bản sao':p.final&&p.revision?'Đã chốt · Có bản chỉnh':p.final||p.sealed?'Đã chốt':'Đang dựng',p.final||p.sealed?'approved':'');
 const date=new Date(p.modified).toLocaleDateString('vi-VN',{day:'2-digit',month:'2-digit',year:'numeric'});
 const top=el('div','','row tags');top.append(sticker,status);
 const meta=el('div','Cập nhật '+date+'   ·   Nguồn V'+p.source,'meta');
 const row=el('div','','actions');
 const editButton=button(p.sealed?'Tạo bản chỉnh':'Mở bản dựng','right',edit,'primary');
 const duplicate=button('Nhân bản','copy',()=>clone(p),'square');duplicate.setAttribute('aria-label','Nhân bản '+p.name);
 if(p.final)row.append(button('Xem bản chốt','play',()=>watch(p),'watch'));
 if(p.missing.length){
   meta.textContent='Thiếu dữ liệu · '+p.missing[0];meta.classList.add('warn');editButton.disabled=duplicate.disabled=true;
 }else cover.onclick=edit;
 row.prepend(editButton);if(!p.sealed)row.append(duplicate);
 body.append(top,el('h2',p.name),meta,row);cover.append(stats);article.append(cover,body);return article;
}
let projects=[],filter='all';
function draw(){
 const query=normalize($('find').value.trim()),sort=$('sort').value;
 const matches=projects.filter(p=>!p.demo&&normalize(label(p)).includes(query));
 const grid=$('grid');grid.replaceChildren();$('demo').replaceChildren();
 const filters={all:()=>true,final:p=>(p.final||p.sealed)&&!p.copy,copy:p=>p.copy};
 for(const [key,fn] of Object.entries(filters)){
   $(key).setAttribute('aria-pressed',key===filter);$(key).dataset.count=matches.filter(fn).length;
   $(key).onclick=()=>{filter=key;draw()};
 }
 matches.sort((a,b)=>sort==='chapter'?(a.chapter||999)-(b.chapter||999):sort==='name'?a.name.localeCompare(b.name,'vi'):b.modified-a.modified);
 for(const p of matches.filter(filters[filter]))grid.append(card(p));
 if(!grid.children.length)grid.append(el('p',query?'Không tìm thấy dự án.':'Chưa có dự án trong nhóm này.'));
 const demo=projects.find(p=>p.demo);
 if(demo&&filter==='all'&&(!query||normalize(demo.name).includes(query))){
   const text=el('div');text.append(el('strong','Dự án mẫu'),el('p','4 cảnh · 12 giây · Thử công cụ, nhân vật và máy quay'));
   $('demo').append(icon('layers',28),text,button('Mở bản mẫu','right',()=>open(demo)));
 }
}
$('find').oninput=draw;$('sort').onchange=draw;
document.querySelector('.search').prepend(icon('lookup'));
if(window.desktop){
 $('open').hidden=false;$('open').prepend(icon('folder'));
 $('open').onclick=async()=>{
   const id=await window.desktop.pick();if(!id)return;
   const p=projects.find(a=>a.id===id);
   if(!p)return message('Chọn project.mrdee trong thư mục VIDEO của Studio này.');
   p.sealed?clone(p):open(p);
 };
}
async function load(){
 const r=await fetch('/api/list');if(!r.ok)throw Error('Không đọc được danh sách dự án');
 projects=await r.json();draw();
}
window.addEventListener('pageshow',()=>load().catch(e=>message(e.message)));
