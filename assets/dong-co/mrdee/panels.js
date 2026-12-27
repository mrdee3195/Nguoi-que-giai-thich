import {looks,combination,castStyles,castLook} from './looks.js';
import {tints} from './hair.js';
import {fabric,palette,jackets,shirtCuts,finishes,newBottoms,trouserTones,trouserTone} from './tailor.js';
import {lookKeys} from './wardrobe.js';
import {changeCostume,detailed,isDressed} from './tailoring.js';
import {icon} from './icons.js';
import {presets} from './library.js';
const tags=[
 ['Nội thất',/desk(?!_lamp)|table|stool|seat|sofa|chair|bed/i],
 ['Đèn',/lamp|lantern|light/i],
 ['Trang trí',/vase|stationery|clock|picture|frame|ceramic/i],
 ['Cây & đá',/plant|tree|grass|botany|boulder|rock/i],
 ['Xe cộ',/car|police|suv|truck|bike/i],
 ['Đồ dùng',/barrel|crate|watering|can_/i]
];
const titles={boulder_01:'Đá tảng',cartoon_car_80s:'Ô tô cổ',police_suv:'Xe tuần tra',sheriff_car:'Xe cảnh sát',anthurium_botany_01:'Hồng môn',grass_medium_01:'Bụi cỏ',watering_can_metal_01:'Bình tưới',wooden_barrels_01:'Thùng gỗ tròn',wooden_crate_01:'Thùng gỗ',desk_lamp_arm_01:'Đèn đọc sách'};
export const modelName=a=>titles[a.file.split('/').pop().replace(/(_1k)?\.[^.]+$/,'')]||a.name;
const groupOf=a=>tags.find(([,p])=>p.test(a.file.split('/').pop()))?.[0]||'Khác';
const clothes={hair:'Tóc',shirt:'Áo',pants:'Quần',dress:'Váy liền',outfit:'Phối sẵn',hat:'Mũ',glasses:'Kính',earrings:'Hoa tai',necklace:'Vòng cổ',bracelet:'Vòng tay',watch:'Đồng hồ',person:'Mẫu vai',mood:'Cảm xúc'};
const palettes=['#f6d9bb','#deddfb','#cde3e2','#ffe2cf','#d2def1','#efd4df'];
let slot=globalThis.location?.hash==='#mau-vai'?'person':'hair',filter='Tất cả',query='',favorite=false;
let cutFilter='Tất cả';
const cutGroup=k=>newBottoms[k]?'Ống rộng '+newBottoms[k].group.toLowerCase():(k==='skirt'||k==='pleat'?'Váy':'Khác');
const favKey='mrdee.favorites';
let hearts=new Set();
try{hearts=new Set(JSON.parse(localStorage.getItem(favKey)||'[]'))}catch{}
const flip=id=>{
 if(hearts.has(id))hearts.delete(id);else hearts.add(id);
 try{localStorage.setItem(favKey,JSON.stringify([...hearts]))}catch{}
};
export function panels({node,btn,options,safeName,toast}){
 function search(label,value,update){
   const wrap=node('label','','search'),input=node('input');
   input.type='search';input.value=value;input.placeholder=label;input.setAttribute('aria-label',label);
   input.oninput=()=>update(input.value);wrap.append(icon('search'),input);return wrap;
 }
 function filters(labels,current,change){
   const row=node('div','','filters');
   for(const title of labels)row.append(btn(title,()=>change(title),title===current));
   return row;
 }
 function tile(label,selected=false){
   const b=btn('',null,selected),art=node('span','','art');
   b.className='tile';b.title=label;b.setAttribute('aria-label',label);
   b.append(art,node('span',label,'tileName'));return [b,art];
 }
 function rack(title,description){
   const b=node('div','','row rack');b.append(node('b',title),node('small',description));return b;
 }
 function favoriteButton(on,fn){
   const b=btn('',fn,on);b.className='star icon';b.title=on?'Bỏ yêu thích':'Yêu thích';b.setAttribute('aria-label',b.title);b.append(icon('star',15));return b;
 }
 function shelf(api,catalog,insert){
   const box=node('div','','shelf'),grid=node('div','','tiles'),bar=node('div','','row'),categories=node('div'),top=node('div');
   const models=catalog.filter(a=>a.group==='model'),groups=['Tất cả',...new Set(models.map(groupOf))];
   const sorter=['ceramic_vase','desk_lamp','potted_plant','WoodenTable','Lantern','painted_wooden','cartoon_car','anthurium','watering_can','wooden_crate','stationery','flower_green_tree'];
   const rank=a=>{const i=sorter.findIndex(k=>a.file.includes(k));return i<0?100:i};
   models.sort((a,b)=>rank(a)-rank(b));
   let observer;
   function refresh(){
     observer?.disconnect();grid.replaceChildren();
     const hits=models.filter(a=>(!favorite||hearts.has(a.id))&&(filter==='Tất cả'||filter===groupOf(a))&&safeName([modelName(a),groupOf(a),a.file].join(' ')).includes(safeName(query)));
     categories.replaceChildren(filters(groups,filter,t=>{filter=t;refresh()}));
     top.replaceChildren(rack(favorite?'Đã yêu thích':filter==='Tất cả'?'Mô hình 3D':filter,hits.length+' vật thể'));
     if(!hits.length){
       const empty=node('div','','empty');empty.append(node('p',favorite?'Bấm ngôi sao trên hình để lưu món anh hay dùng.':'Không tìm thấy vật phù hợp.'),btn('Xem tất cả',()=>{favorite=false;query='';filter='Tất cả';bar.querySelector('input').value='';fav.setAttribute('aria-pressed',false);refresh()}));grid.append(empty);return;
     }
     observer=new IntersectionObserver(entries=>{
       for(const {target,isIntersecting} of entries){
         if(!isIntersecting||!target.isConnected)continue;
         observer.unobserve(target);
         api.thumbnail(target.dataset.file).then(url=>{
           const img=new Image();img.alt=target.dataset.label;img.src=url;target.prepend(img);target.classList.remove('waiting');
         }).catch(()=>{target.textContent='Lỗi tải hình';target.classList.remove('waiting')});
       }
     },{root:document.getElementById('panel'),rootMargin:'100px'});
     for(const a of hits){
       const item=node('div','','item'),[b,art]=tile(modelName(a));
       b.title='Thêm '+modelName(a);b.onclick=()=>insert(a);
       art.classList.add('waiting');art.dataset.file=a.file.slice('tai-nguyen/'.length);art.dataset.label=modelName(a);
       const star=favoriteButton(hearts.has(a.id),()=>{flip(a.id);refresh()});
       const plus=node('span','','addBadge');plus.append(icon('plus',13));art.append(plus);
       item.append(b,star);grid.append(item);observer.observe(art);
     }
   }
   const fav=favoriteButton(favorite,()=>{favorite=!favorite;fav.setAttribute('aria-pressed',favorite);refresh()});
   fav.title='Chỉ hiện mục yêu thích';
   bar.append(search('Tìm đồ vật…',query,v=>{query=v;refresh()}),fav);box.append(bar,categories,top,grid);refresh();return box;
 }
 function wardrobe(api,id,edit,update,bank){
   const wrap=node('div','','wardrobe'),grid=node('div','','tiles'),title=node('div'),tabs=node('div'),layerTabs=node('div'),colors=node('div');
   const activeKey={hair:'hairColor',shirt:'color',middle:'middleColor',outer:'outerColor',pants:'pantsColor'};
   const sub={shirt:'1 · Áo trong',middle:'2 · Lớp giữa',outer:'3 · Áo ngoài'};
   const strip=node('div','','tryOn'),large=btn('',()=>showTurnaround()),current=node('div','','summary');
   const figure=(side=false)=>api.portrait(id,edit,side?'side':'outfit');
   const reset=btn('Khôi phục',()=>update(Object.fromEntries(lookKeys.map(k=>[k,undefined]))));
   const layerName=k=>presets[k][edit[k]||'original'];
   const worn=Object.keys(sub).filter(k=>k==='shirt'||edit[k]&&edit[k]!=='original');
   large.title='Xem trước và sau';large.className='figure';large.append(figure(),icon('full',12));
   const onePiece=edit.dress&&edit.dress!=='original';
   if(onePiece)current.append(node('b',layerName('dress')),node('small','Váy liền thân'));
   else current.append(node('b',worn.map(layerName).join(' · ')),node('small',layerName('pants')+' · '+worn.length+' lớp áo'));
   const detail=detailed(api.plan,edit);
   if(isDressed(edit)){
     const inspect=btn(detail?'Soi đường may':'Nâng chi tiết',()=>detail?showTurnaround(true):update({tailoring:'detail'}));
     inspect.className='inspect-fabric';
     inspect.title=detail?'Xem cận cảnh trang phục':'Giữ kiểu và màu đã chọn, nâng cổ áo, cúc và đường may';
     current.append(inspect);
   }
   strip.append(large,current,reset);
   function showTurnaround(closeUp=false){
     const turn=node('div','',closeUp?'turn seams':'turn');
     const lower=onePiece||edit.pants&&edit.pants!=='original';
     const options=closeUp?[['seams','Thân trước'],[lower?'waist':'seamsBack',onePiece?'Eo và tà váy':lower?'Cạp và ống':'Thân sau']]:
       [['turnFront','Phía trước'],['turnBack','Phía sau']];
     for(const [part,heading] of options){
       const box=node('div');box.append(api.portrait(id,edit,part),node('p',heading));turn.append(box);
     }
     document.getElementById('heading').textContent=closeUp?'Chi tiết trang phục':'Xem toàn thân';
     const body=document.getElementById('body'),dialog=document.getElementById('pop');
     body.replaceChildren(turn);
     if(detail)body.append(btn(closeUp?'Xem toàn thân':'Soi đường may',()=>showTurnaround(!closeUp)));
     if(!dialog.open)dialog.showModal();
   }
   function draw(){
     grid.replaceChildren();layerTabs.replaceChildren();colors.replaceChildren();
     const group=slot in sub?'shirt':slot;
     tabs.replaceChildren(filters(Object.values(clothes),clothes[group],label=>{
       slot=Object.keys(clothes).find(k=>clothes[k]===label);draw()
     }));
     if(group==='shirt'){
       const options=filters(Object.values(sub),sub[slot],label=>{slot=Object.keys(sub).find(k=>sub[k]===label);draw()});
       options.className='layerOptions';layerTabs.append(options);
     }
     const lower=slot==='pants';
     if(lower){
       const options=filters(['Tất cả','Ống rộng nữ','Ống rộng nam','Váy'],cutFilter,label=>{cutFilter=label;draw()});
       layerTabs.append(options);
     }
     const keyColor=activeKey[slot],color=edit[keyColor],selected=edit[slot]||'original';
     const office=lower&&cutFilter.startsWith('Ống rộng');
     if(slot==='outer'&&jackets[selected]){
       const row=node('div','','filters');
       for(const [value,name] of Object.entries(finishes))row.append(btn(name,()=>update({outerColor:value}),(color||fabric('outer',selected))===value));
       colors.append(row);
     }else if(office||(lower&&newBottoms[selected]&&cutFilter==='Tất cả')){
       const pick=office&&cutGroup(selected)!==cutFilter?Object.keys(newBottoms).find(k=>cutGroup(k)===cutFilter):selected;
       const choice=trouserTone(color,newBottoms[pick].color);
       const row=node('div','','filters');
       for(const [i,value] of trouserTones.entries()){
         const b=btn(i?'Trắng':'Đen',()=>update({pants:pick,pantsColor:value}),choice===value);
         const swatch=node('span');
         swatch.style.cssText='display:inline-block;width:13px;height:13px;margin-right:6px;border:1px solid #898989;border-radius:50%;background:'+value;
         b.prepend(swatch);row.append(b);
       }
       colors.append(row);
     }else if(keyColor){
       const line=node('div','','colors'),setColor=v=>{
         const patch={[keyColor]:v};
         if(selected==='original'&&v&&slot!=='shirt')patch[slot]=({hair:'neat',middle:'vest',outer:'blazer',pants:'denim'})[slot];
         update(patch);
       };
       const original=btn('',()=>setColor(undefined),!color);
       original.className='noColor';original.title='Màu theo mẫu';line.append(original);
       for(const value of slot==='hair'?tints:palette){
         const b=btn('',()=>setColor(value),color===value);
         b.style.background=value;b.title='Chọn màu '+value;b.setAttribute('aria-label',b.title);line.append(b);
       }
       const custom=node('input');custom.type='color';custom.value=color||fabric(slot,selected)||(slot==='hair'?'#302633':'#287881');
       custom.title='Chọn màu tùy ý';custom.onchange=()=>setColor(custom.value);line.append(custom);
       colors.append(line);
     }
     let available=slot==='outfit'?Object.entries(looks).map(([k,item])=>[k,item[0]]):Object.entries(presets[slot]).sort(([a],[b])=>a==='original'?-1:b==='original'?1:0);
     if(slot==='outer'||slot==='shirt'){
       const group=slot==='outer'?jackets:shirtCuts;
       const rank=k=>k==='original'?0:group[k]?1:2;
       available.sort(([a],[b])=>rank(a)-rank(b));
     }
     if(lower&&cutFilter!=='Tất cả')available=available.filter(([k])=>cutGroup(k)===cutFilter);
     const people=slot==='person'?[...Object.entries(castStyles).map(([key,[name]])=>[key,name,castLook(key)]),
       ...bank.filter(x=>x.group==='person'&&x.recipe).map(a=>[a.id,a.name,a.recipe])]:[];
     title.replaceChildren(rack(sub[slot]?.slice(4)||clothes[slot],(available.length+people.length)+' lựa chọn'));
     grid.className='tiles'+(slot==='outfit'||slot==='person'||slot==='dress'?' fashion':'');
     function add(key,label,patch,active){
       const [b,art]=tile(label,active);
       art.style.setProperty('--swatch',palettes[grid.childElementCount%palettes.length]);
       const preview={...edit,...changeCostume(api.plan,edit,patch)};
       if(slot==='hair'){preview.hat='original';preview.accessory='original'}
       if(slot==='earrings')preview.hair='neat';
       if(slot==='mood')preview.glasses='original';
       if(slot==='shirt'||slot==='middle')preview.outer='original';
       if(slot==='shirt')preview.middle='original';
       if(slot in sub)preview.necklace='original';
       if(slot==='watch'||slot==='bracelet'||slot==='pants')preview.outer='original';
       try{art.append(api.portrait(id,preview,slot==='person'||slot==='dress'?'outfit':slot))}catch(e){art.textContent='Không tải được ảnh';b.title=e.message}
       if(active){const tick=node('span','','chosen');tick.append(icon('done',14));art.append(tick)}
       b.dataset.slot=slot;b.dataset.value=key;b.onclick=()=>update(patch);grid.append(b);
     }
     const matches=patch=>Object.entries(patch).every(([k,v])=>edit[k]===v);
     for(const [key,name,patch] of people)add(key,name,patch,matches(patch));
     for(const [key,name] of available){
       const patch=slot==='outfit'?combination(key):{[slot]:key};
       if(slot==='outer'&&jackets[key]&&!finishes[color])patch.outerColor=undefined;
       if(lower&&newBottoms[key]&&office)patch.pantsColor=trouserTone(color,trouserTones[0]);
       if(slot==='hat'||slot==='glasses')patch.accessory='original';
       if(key==='original'&&keyColor&&slot!=='shirt')patch[keyColor]=undefined;
       if(slot==='person')for(const k of lookKeys)if(k!==slot)patch[k]=undefined;
       add(key,name,patch,slot==='outfit'?matches(patch):slot==='person'?selected===key&&lookKeys.every(k=>k===slot||!edit[k]):selected===key);
     }
   }
   wrap.append(strip,tabs,layerTabs,colors,title,grid);draw();return wrap;
 }
 return {wardrobe,shelf,search,filters,rack,favoriteButton};
}
