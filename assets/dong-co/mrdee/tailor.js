// Each garment is drawn in normalized torso coordinates, following the same hip and shoulder transform.
// Office trousers are deliberately monochrome. Preserve light and shadow even on black.
export const trouserTones=['#181818','#f7f7f7'];
export function trouserTone(hex,fallback=trouserTones[0]){
 if(!/^#([0-9a-f]{2})\1\1$/i.test(hex))return fallback;
 return trouserTones[Number(parseInt(hex.slice(1,3),16)>=128)];
}
export const newBottoms={
 officeDrapeF:{group:'Nữ',label:'Nữ · Vải rủ',color:trouserTones[0],weave:'satin',width:.362,ankle:.088,flare:.012},
 officeCottonF:{group:'Nữ',label:'Nữ · Cotton',color:trouserTones[0],weave:'cotton',width:.351,ankle:.107,flare:.025},
 officeKhakiF:{group:'Nữ',label:'Nữ · Kaki',color:trouserTones[0],weave:'twill',width:.332,ankle:.114,flare:.005},
 officeDrapeM:{group:'Nam',label:'Nam · Vải ly',color:trouserTones[0],weave:'satin',width:.326,ankle:.103,flare:0},
 officeCottonM:{group:'Nam',label:'Nam · Cotton',color:trouserTones[0],weave:'cotton',width:.324,ankle:.119,flare:-.009},
 officeKhakiM:{group:'Nam',label:'Nam · Kaki',color:trouserTones[0],weave:'twill',width:.334,ankle:.109,flare:-.004}
};
export const dresses={
 ivoryMidi:{label:'Kem đai mảnh',color:'#f5eddf',length:.915,radius:.502},
 laceBow:{label:'Trắng cổ ren',color:'#fff6e7',length:.598,radius:.453},
 navyPleat:{label:'Polo xếp ly',color:'#24263d',length:.664,radius:.557}
};
export const officeShirts={skyStripe:'Sơ mi khoác len',knotShoulder:'Nhún lệch vai'};
export const shirtCuts={shirtLong:'Sơ mi dài',shirtRoll:'Sơ mi xắn',shirtShort:'Sơ mi cộc',poloShort:'Polo cộc',poloLong:'Polo dài'};
export const jackets={suitSlim:'Vest hai khuy',suitDouble:'Vest hai hàng',cityMen:'Blazer nam',cityWomen:'Blazer nữ',cropWomen:'Blazer lửng'};
export const finishes={'#f5f3ed':'Trắng','#1c1c20':'Đen','#81563e':'Nâu','#302943':'Tím than','#88898d':'Caro xám'};
export const layers={
 shirt:{original:'Áo gốc',tee:'Áo thun',collar:'Sơ mi',polo:'Polo',striped:'Kẻ ngang',mandarin:'Cổ tàu',turtle:'Cổ lọ',jersey:'Thể thao',hoodie:'Áo nỉ',sailor:'Thủy thủ',coat:'Áo cài nút',scarf:'Khăn quàng',wrap:'Cổ chéo',...officeShirts,...shirtCuts},
 middle:{original:'Bỏ lớp giữa',vest:'Ghi lê',knit:'Len cổ V',argyle:'Len quả trám',denim:'Ghi lê bò',cardigan:'Cardigan',suspender:'Dây đeo',hood:'Nỉ kéo khóa',bib:'Yếm vải'},
 outer:{original:'Bỏ áo ngoài',blazer:'Blazer',trench:'Măng tô',bomber:'Bomber',jean:'Khoác jean',leather:'Khoác da',parka:'Phao chần',haori:'Haori',varsity:'Bóng chày',linen:'Khoác đũi',...jackets},
 pants:{original:'Chân que',denim:'Jean lửng',khaki:'Kaki',short:'Quần đùi',pleat:'Xếp ly',suit:'Quần tây',cargo:'Túi hộp',sport:'Thể thao',linen:'Ống rộng',jogger:'Bo gấu',cuff:'Jean xắn',skirt:'Chữ A',sailor:'Cạp cao',
   ...Object.fromEntries(Object.entries(newBottoms).map(([k,v])=>[k,v.label]))}
};
export const palette=['#eee3cf','#26374b','#548aa3','#267d79','#636d44','#b76a41','#a94547','#806292'];
const paint={
 shirt:{tee:'#347879',collar:'#e9e3d6',polo:'#347369',striped:'#f5e5cb',mandarin:'#862f3b',turtle:'#493745',jersey:'#184c85',hoodie:'#bc623b',sailor:'#f1eada',coat:'#264657',scarf:'#435968',wrap:'#568888',skyStripe:'#d3e0ed',knotShoulder:'#1a1920'},
 middle:{vest:'#64464a',knit:'#b3763d',argyle:'#568084',denim:'#6385a5',cardigan:'#bb7150',suspender:'#875340',hood:'#637453',bib:'#995c36'},
 outer:{blazer:'#2c4260',trench:'#c29565',bomber:'#4c685c',jean:'#416d97',leather:'#503a3a',parka:'#b46432',haori:'#497673',varsity:'#993842',linen:'#bead93'},
 pants:{denim:'#416ca2',khaki:'#be925b',short:'#286256',pleat:'#b55248',suit:'#35364a',cargo:'#697452',sport:'#214877',linen:'#b49a82',jogger:'#495068',cuff:'#4c7e8f',skirt:'#7f4258',sailor:'#334454'}
};
export const fabric=(part,key)=>shirtCuts[key]&&part==='shirt'?(key.startsWith('polo')?'#315064':'#eaeff3'):jackets[key]&&part==='outer'?'#302943':paint[part]?.[key]??(part==='pants'?newBottoms[key]?.color:undefined);
const ink='#251f2c',white='#fff1cf',gold='#e1b167';
const pathCache=new Map();
function draw(c,d,fill,stroke=ink,width=.018){
 if(!pathCache.has(d))pathCache.set(d,new Path2D(d));
 const p=pathCache.get(d);c.lineJoin=c.lineCap='round';
 if(fill){c.fillStyle=fill;c.fill(p)}
 if(stroke){c.strokeStyle=stroke;c.lineWidth=width;c.stroke(p)}
 return p;
}
function seam(c,d,color='#ffefce99',w=.012){draw(c,d,null,color,w)}
function dot(c,x,y,r=.018,fill=gold){
 c.beginPath();c.arc(x,y,r,0,2*Math.PI);c.fillStyle=fill;c.fill();c.lineWidth=.009;c.strokeStyle=ink;c.stroke();
}
function pair(c,fn){
 for(const side of [-1,1]){c.save();c.scale(side,1);fn(side);c.restore()}
}
export function tone(color,amount){
 return '#'+color.slice(1).match(/../g).map(v=>{
   const n=parseInt(v,16);
   return Math.round(n+(amount>0?255-n:n)*amount).toString(16).padStart(2,'0');
 }).join('');
}
function cloth(c,base){
 const g=c.createLinearGradient(-.34,0,.56,.13);
 g.addColorStop(0,tone(base,-.18));g.addColorStop(.43,base);g.addColorStop(.76,tone(base,.1));g.addColorStop(1,tone(base,-.22));
 return g;
}
function chestPocket(c,x,y,f){
 c.save();c.translate(x,y);
 draw(c,'M0 0H.19V.132L.096 .166 0 .132Z',f,ink,.012);
 draw(c,'M0 0H.19L.1 .061Z','#fff3',ink,.011);dot(c,.096,.04,.012);c.restore();
}
function inner(c,k,base,back){
 const light=tone(base,.32),deep=tone(base,-.39);
 if(k==='striped'){
   c.fillStyle='#244465';for(let y=.305;y<1;y+=.134)c.fillRect(-.55,y,1.1,.05);
 }
 if(k==='jersey'){
   pair(c,()=>seam(c,'M.125 .08L.47 .459',white,.055));
   draw(c,'M-.064 .455H.103L.015 .708H-.056L.034 .504H-.064Z',white,null);
 }
 if(back){
   seam(c,'M-.42 .352Q0 .446 .42 .352',deep,.016);
   if(k==='hoodie')draw(c,'M-.395 .137Q0 .026 .395 .137Q.335 .441 0 .517Q-.335 .441 -.395 .137Z',cloth(c,base));
   return;
 }
 if(k==='tee'||k==='striped'||k==='jersey'){
   seam(c,'M-.266 .105 Q-.217 .39 0 .353 Q.216 .39 .266 .105',deep,.054);
   seam(c,'M-.266 .101 Q-.217 .375 0 .342 Q.216 .375 .266 .101',white,.014);
   if(k==='tee'){
     draw(c,'M.116 .416H.291V.539L.2 .59 .116 .539Z',light,deep,.014);
     seam(c,'M.126 .445H.283',deep);
   }
 }else if(['collar','polo','coat'].includes(k)){
   const end=k==='polo'?.53:.946;
   seam(c,'M0 .166V'+end,deep,.048);seam(c,'M0 .166V'+end,light,.029);
   pair(c,()=>draw(c,'M0 .22L.232 .113 .336 .272 .139 .395Z',k==='polo'?deep:light,deep));
   for(let i=.353;i<end;i+=.145)dot(c,0,i,k==='coat'?.032:.02,k==='coat'?gold:white);
   if(k==='collar')chestPocket(c,.139,.449,base);
   if(k==='coat')pair(c,()=>seam(c,'M.163 .786L.365 .704',gold,.031));
 }else if(k==='wrap'||k==='sailor'){
   pair(c,()=>draw(c,'M.365 .186L.223 .078 0 .315 0 .473Z',k==='sailor'?'#244369':light));
   if(k==='wrap'){seam(c,'M.333 .149L-.44 .739',light,.105);seam(c,'M.327 .173L-.434 .749',deep,.014)}
   else{draw(c,'M0 .365L.121 .625 0 .704 -.118 .625Z','#aa4036');dot(c,0,.413,.052,'#e1594a')}
 }else if(k==='mandarin'){
   draw(c,'M-.29 .097L-.289 .245Q0 .358 .289 .245V.097Z',deep);
   seam(c,'M0 .24V.975',gold,.024);
   for(const y of [.344,.498,.652,.806]){
     c.save();c.translate(0,y);seam(c,'M-.117 0C-.087 -.082 -.046 .056 .025 0S.097 -.024 .116 0',gold,.022);
     dot(c,0,0,.03);c.restore();
   }
 }else if(k==='hoodie'){
   pair(c,()=>{
     draw(c,'M.015 .31Q.383 .318 .381 .157L.191 .064Z',light,deep);
     seam(c,'M.105 .306V.522',white,.019);dot(c,.105,.53,.019,white);
   });
   draw(c,'M-.176 .649H.176L.306 .832Q0 .905 -.306 .832Z',tone(base,-.16),deep);
   seam(c,'M.174 .663L.263 .787 M-.174 .663L-.263 .787');
 }else if(k==='scarf'||k==='turtle'){
   if(k==='scarf')draw(c,'M.03 .208L.192 .198 .308 .731 .113 .796Z','#ba5241');
   draw(c,'M-.341 .117Q0 .173 .341 .117L.337 .293Q0 .429 -.337 .293Z',k==='scarf'?'#d86442':light,deep);
   seam(c,'M-.297 .265Q0 .373 .297 .265',k==='scarf'?gold:base,.022);
 }
}
function middle(c,k,base,back){
 const deep=tone(base,-.36),light=tone(base,.32);
 if(k==='suspender'||k==='bib'){
   pair(c,()=>{
     const d=back?'M.23 .164L-.25 .899':'M.23 .164L.19 .9';
     seam(c,d,ink,.106);seam(c,d,base,.076);
     if(!back)draw(c,'M.163 .412H.258V.489H.163Z',gold);
   });
   if(k==='bib')draw(c,'M-.413 .889L-.281 .464H.281L.413 .889Z',cloth(c,base));
   if(!back&&k==='bib')chestPocket(c,-.091,.542,deep);
   return;
 }
 const open=['hood','cardigan','denim'].includes(k);
 pair(c,()=>{
   const cut=back?'M0 .105H.436L.564 .936H0Z':open?
     'M.306 .082 L.138 .36 L.094 .919 H.524 V.151Z':'M.27 .088L0 .478V.887L.105 .961 .509 .88V.169Z';
   const panel=draw(c,cut,cloth(c,base),deep,.02);
   c.clip(panel);
   if(k==='argyle')for(let i=0;i<3;i++)for(let j=0;j<2;j++){
     c.save();c.translate(i*.18,j*.24+.578);
     draw(c,'M0 -.12L.09 0 0 .12 -.09 0Z',(i+j)%2?deep:'#eac396',null);
     c.restore();
   }
   if(back){seam(c,'M0 .31H.46',light);return}
   if(k==='knit'||k==='argyle'){
     seam(c,'M0 .48L.28 .101',deep,.084);seam(c,'M0 .481L.28 .104',white,.025);
     seam(c,'M0 .831H.51',light,.054);
   }else if(open){
     const d='M.292 .107L.141 .364 .094 .912';
     seam(c,d,deep,.085);seam(c,d,light,.029);
     if(k==='denim')chestPocket(c,.174,.431,base);
     if(k==='hood'){seam(c,'M.21 .288V.508',white,.022);dot(c,.21,.515,.017,white)}
     if(k==='cardigan')seam(c,'M.208 .677H.42',light,.047);
   }else seam(c,'M.128 .683L.335 .644',light,.032);
 });
 if(!back&&k==='vest')for(const y of [.541,.676,.811])dot(c,0,y,.023);
 if(!back&&k==='cardigan')for(const y of [.467,.606,.745])dot(c,.151,y,.025,white);
}
function cover(c,k,base,back,layered){
 const light=tone(base,.22),deep=tone(base,-.36);
 const long=k==='trench'||k==='haori',tail=long?1.139:.932;
 const lapel=['blazer','trench','leather'].includes(k);
 if(back){
   draw(c,'M-.452 .285Q-.235 -.03 .235 .079Q.405 .131 .45 .285L.49 '+tail+'H-.49Z',cloth(c,base),ink,.029);
   seam(c,'M-.414 .329Q0 .418 .414 .329',deep,.02);seam(c,'M0 .372V'+tail,deep);
 }
 pair(c,side=>{
   c.save();c.scale(layered?1.035:1,1);
   if(!back){
     const edge=layered?.205:.145;
     const d='M.236 .107Q.486 .118 .491 .334L.532 '+tail+'L'+edge+' '+(tail-.025)+'Q'+(edge-.045)+' .598 .239 .313Z';
     const p=draw(c,d,cloth(c,base),ink,.029);
     c.save();c.clip(p);
     seam(c,'M.49 .277Q.373 .375 .444 .757','#170f232b',.072);
     if(k==='parka')for(let i=0;i<5;i++){
       c.save();c.translate(0,i*.14+.26);seam(c,'M.15 0Q.344 .061 .536 0',deep,.023);seam(c,'M.15 .025Q.344 .084 .536 .025',light,.016);c.restore();
     }
     if(k==='bomber'||k==='varsity'){
       seam(c,'M0 .88H.58',deep,.09);seam(c,'M0 .88H.58',white,.018);
     }
     if(k==='jean'){
       seam(c,'M.22 .344H.53M.245 .157L.219 .919',white,.012);
       chestPocket(c,.248,.381,base);
     }
     if(k==='varsity'&&side===1){
       draw(c,'M.258 .389H.318L.36 .492 .404 .389H.457L.391 .548H.333Z',white,deep);
     }
     if(k==='leather')seam(c,'M.242 .695L.42 .543','#e5dbcf',.026);
     else if(k!=='parka'&&k!=='haori')seam(c,'M.262 .734L.427 .662',deep,.042);
     c.restore();
     if(lapel)draw(c,'M.24 .123L.423 .28 .323 .299 .39 .373 .174 .608 .203 .308Z',light,deep,.021);
     else seam(c,'M.255 .127Q.195 .358 '+edge+' '+(tail-.04),k==='haori'?deep:light,k==='haori'?.075:.028);
     if(k==='trench')for(const y of [.625,.805,.979])dot(c,.249,y,.023);
     if(k==='linen')chestPocket(c,.231,.423,light);
   }
   const sleeve=k==='varsity'?'#e8d2a4':base;
   draw(c,'M.334 .171Q.576 .189 .583 .435L.433 .479Q.389 .366 .334 .171Z',cloth(c,sleeve),deep,.019);
   seam(c,'M.446 .447L.565 .416',tone(sleeve,.28),.025);c.restore();
 });
}
export function applyLayers(spec,e,profileStyle){
 const inside=e.shirt&&e.shirt!=='original'?e.shirt:profileStyle;
 const mid=e.middle&&e.middle!=='original',outer=e.outer&&e.outer!=='original';
 const color=e.color||fabric('shirt',inside)||spec.body.color;
 if(inside||e.color)spec.body={...spec.body,color,dark:tone(color,-.45)};
 if(inside){
   spec.body.tex=undefined;

 }
 for(const back of [false,true]){
   const slot=back?'clothesBack':'clothes',over=back?'clothesBackOver':'clothesOver';
   const old=spec[slot],original=spec[over];
   if(inside||mid)spec[slot]=(c,D,x,y,w,h,K)=>{
     if(!inside)old?.(c,D,x,y,w,h,K);
     c.save();c.translate(0,y);c.scale(w,h);
     if(inside)inner(c,inside,color,back);
     if(mid)middle(c,e.middle,e.middleColor||fabric('middle',e.middle),back);
     c.restore();
   };
   if(outer)spec[over]=(c,D,x,y,w,h,K)=>{
     original?.(c,D,x,y,w,h,K);
     c.save();c.translate(0,y);c.scale(w,h);
     cover(c,e.outer,e.outerColor||fabric('outer',e.outer),back,mid);
     c.restore();
   };
 }
}
export function trousers(c,k,color,back){
 // Fallback for legacy canvases without the detail renderer.
 if(newBottoms[k]){color=trouserTone(color,newBottoms[k].color);k='linen'}
 const length=({short:.285,pleat:.452,denim:.575,khaki:.51,suit:.658,cargo:.601,sport:.346,linen:.693,jogger:.73,cuff:.652,skirt:.505,sailor:.532})[k];
 const skirt=k==='pleat'||k==='skirt',width=skirt?.442:k==='linen'?.414:k==='jogger'?.304:.357;
 const deep=tone(color,-.36),light=tone(color,.35);
 const d=skirt?'M-.319 0H.319L.442 .505Q0 .575 -.442 .505Z':
 'M-.318 0H.318L'+width+' '+length+'H.075L0 .171L-.075 '+length+'H-'+width+'Z';
 const p=draw(c,d,cloth(c,color),ink,.029);
 c.save();c.clip(p);
 pair(c,()=>{
   if(k==='pleat')for(let i=0;i<3;i++){
     c.save();c.translate(i*.11,0);draw(c,'M.015 .004L.081 .545 .014 .55Z',deep,null);c.restore();
   }
   if(k==='sailor')for(const y of [.138,.228,.318])dot(c,.207,y,.023);
   if(k==='cargo')chestPocket(c,.158,.221,deep);
   if(k==='sport')seam(c,'M.289 .03L.309 .338',white,.037);
   if(k==='jogger'||k==='cuff')seam(c,'M0 '+(length-.037)+'H.39',k==='cuff'?light:deep,.084);
   if(k==='suit'||k==='linen')seam(c,'M.159 .151L.211 '+length,deep,.013);
   if(back&&!skirt)chestPocket(c,.098,.11,deep);
   if(!skirt&&!back)seam(c,'M.135 .049Q.215 .15 .322 .163','#fff6dd9c');
   if(k==='skirt')seam(c,'M0 .465L.439 .438',white,.037);
   if(!skirt)seam(c,'M.07 '+(length-.033)+'H.43','#fff4cc73');
 });
 c.restore();
 draw(c,'M-.321 0H.321V.074H-.321Z',k==='sport'||k==='jogger'?deep:'#372834');
 if(!back){
   if(k==='sport'||k==='jogger')seam(c,'M-.072 .176L0 .041L.067 .148',white,.021);
   else draw(c,'M-.06 0H.06V.074H-.06Z',gold);
 }
}
