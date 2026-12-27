import {layers,applyLayers,trousers,fabric,newBottoms,dresses} from './tailor.js';
import {cuts,styleHair} from './hair.js';
// Character overlays use the same local coordinates in the contact sheet and in the film.
export const wear={
 hair:cuts,
 dress:{original:'Bỏ váy',...Object.fromEntries(Object.entries(dresses).map(([id,d])=>[id,d.label]))},
 ...layers,
 hat:{original:'Bỏ mũ',cap:'Lưỡi trai',hat:'Nón lá',beanie:'Mũ len',beret:'Bê rê',fedora:'Phớt'},
 glasses:{original:'Không kính',round:'Kính tròn',square:'Gọng vuông',dark:'Kính râm'},
 earrings:{original:'Bỏ hoa tai',pearl:'Ngọc trai',ring:'Vòng vàng',jade:'Giọt ngọc'},
 necklace:{original:'Bỏ vòng cổ',coin:'Mặt đồng xu',jade:'Cẩm thạch',pearl:'Ngọc trai',silver:'Pha lê',star:'Ngôi sao',choker:'Vòng sát cổ',chain:'Dây vàng',beads:'Chuỗi gỗ'},
 bracelet:{original:'Bỏ vòng tay',jade:'Ngọc bích',beads:'Hạt gỗ',gold:'Lắc vàng',thread:'Chỉ đỏ',leather:'Dây da',silver:'Bạc đôi',pearl:'Ngọc trai'},
 watch:{original:'Bỏ đồng hồ',classic:'Dây da',gold:'Mạ vàng',sport:'Thể thao'}
};
export const colorKeys=['color','hairColor','middleColor','outerColor','pantsColor'];
export const lookKeys=['person','accessory',...colorKeys,...Object.keys(wear)];
const ink='#201e2b',gold='#edb954',paper='#fff2d9';
function plate(c,path,fill,stroke=ink,w=.019){
 const shape=new Path2D(path);
 if(fill){c.fillStyle=fill;c.fill(shape)}
 if(stroke){c.strokeStyle=stroke;c.lineWidth=w;c.lineJoin='round';c.stroke(shape)}
}
function oval(c,x,y,rx,ry,fill,stroke=ink,w=.018){
 c.beginPath();c.ellipse(x,y,rx,ry,0,0,2*Math.PI);
 if(fill){c.fillStyle=fill;c.fill()}
 if(stroke){c.strokeStyle=stroke;c.lineWidth=w;c.stroke()}
}
function hat(c,k){
 if(k==='hat'){
   plate(c,'M-.77 -.17 Q-.52 -.38 0 -.73 Q.45 -.42 .77 -.17 Q0 -.08 -.77 -.17Z','#ffdf95');
   for(const x of [-.51,-.28,0,.28,.51])plate(c,'M0 -.69 L'+x+' -.17',null,'#b48147',.011);
 }else if(k==='cap'){
   plate(c,'M-.54 -.17 C-.51 -.79 .46 -.83 .54 -.2 Q0 -.32 -.54 -.17Z','#b84437');
   plate(c,'M-.54 -.18 Q.17 -.42 .75 -.15 Q.82 -.04 .43 -.1 Q0 -.18 -.54 -.18Z','#f57a45');
   oval(c,.08,-.42,.08,.08,paper);oval(c,0,-.656,.048,.025,'#b84437');
 }else if(k==='beanie'){
   plate(c,'M-.5 -.2 Q-.55 -.69 -.04 -.7 Q.51 -.73 .52 -.25Z','#286975');
   oval(c,0,-.72,.092,.093,paper);
   plate(c,'M-.55 -.32 Q0 -.45 .55 -.32 L.54 -.12 Q0 -.22 -.55 -.12 Z','#42a69d');
   for(let i=-5;i<=5;i++) {const x=i*.092,y=-.35+.21*x*x;plate(c,'M'+x+' '+y+'v.14',null,'#246571',.018)}
 }else if(k==='beret'){
   plate(c,'M-.52 -.24 C-.9 -.52 -.14 -.8 .36 -.63 Q.71 -.48 .46 -.22 Q-.05 -.35 -.52 -.24Z','#a83960');
   oval(c,-.33,-.447,.047,.052,gold);
 }else if(k==='fedora'){
   plate(c,'M-.49 -.28 L-.38 -.65 Q-.29 -.74 -.06 -.65 Q.36 -.78 .4 -.59 L.52 -.23Z','#905736');
   plate(c,'M-.45 -.4 L.47 -.39 .51 -.23 -.49 -.25Z','#362c31');
   oval(c,0,-.245,.7,.07,'#ba8355');
 }
}
function jewels(c,e){
 const g=e.glasses,k=e.earrings;
 for(const d of [-1,1]){
   c.save();c.scale(d,1);
   if(k==='pearl')oval(c,.516,.127,.045,.045,paper);
   if(k==='ring'){oval(c,.52,.16,.065,.098,null,ink,.04);oval(c,.52,.16,.065,.098,null,gold,.019)}
   if(k==='jade'){oval(c,.525,.09,.03,.03,gold);plate(c,'M.53 .12 Q.63 .29 .53 .31 Q.43 .29 .53 .12Z','#39bc9e')}
   if(g&&g!=='original'){
     plate(c,'M0 .012 L.055 .012 M.354 -.015 L.5 -.073',null,ink,.026);
     if(g==='round')oval(c,.203,.014,.15,.143,'#728db91a',ink,.025);
     else plate(c,'M.049 -.086 Q.2 -.116 .38 -.09 L.349 .085 Q.324 .147 .111 .122 Q.056 .108 .049 -.086Z',g==='dark'?'#323345':'#728db924',ink,.024);
     plate(c,'M.242 -.046 l.049 .058',null,'#ffffffad',.022);
   }
   c.restore();
 }
}
function watch(c,k){
 const sport=k==='sport',metal=k==='gold',edge=metal?gold:'#e0dbca';
 plate(c,'M-.054 -.109 H.054 V.109 H-.054Z',metal?'#b28240':sport?'#22646b':'#833c26');
 if(sport){
   plate(c,'M-.08 -.075 H.08 V.075 H-.08Z','#192b39');
   plate(c,'M-.06 .01 L-.03 .01 -.01 -.037 .02 .037 .04 0 .06 0',null,'#76efd5',.013);
 }else{
   oval(c,0,0,.092,.092,edge);oval(c,0,0,.067,.067,metal?'#244241':paper,ink,.009);
   plate(c,'M.04 -.02 L0 0 -.03 -.037',null,metal?paper:ink,.016);
 }
}
function necklace(c,k){
 const gem=k==='jade',sil=k==='silver'||k==='star',color=sil?'#e5eeff':gold;
 const line=k==='pearl'||k==='beads';
 const y=k==='choker'?.318:line?.418:k==='chain'?.445:.539;
 if(k==='choker'){
   plate(c,'M-.254 .151 Q0 .391 .254 .151 L.23 .267 Q0 .464 -.23 .267Z','#3a2632');
   oval(c,0,.319,.047,.05,gold);oval(c,0,.319,.023,.026,'#ed6c69',null);return;
 }
 const path='M-.233 .136 Q-.222 '+(y-.063)+' 0 '+y+' Q.222 '+(y-.063)+' .233 .136';
 plate(c,path,null,'#231b29b0',.038);plate(c,path,null,color,.021);
 if(line||k==='chain'){
   for(let i=-6;i<=6;i++){
     const t=Math.abs(i)/6;
     oval(c,Math.sign(i)*(.444*t-.211*t*t),y-.126*t+(.262-y)*t*t,
       line?.031:.019,line?.031:.022,k==='beads'?(i%3?'#994432':gold):k==='chain'?gold:paper,ink,.008);
   }
   return;
 }
 oval(c,0,y,.019,.032,color,ink,.008);
 c.save();c.translate(0,y+.078);
 if(gem){oval(c,0,0,.077,.088,'#46b691');oval(c,0,0,.032,.042,'#247165',null);oval(c,-.018,-.052,.022,.009,paper,null)}
 if(k==='coin'){oval(c,0,0,.075,.077,gold);oval(c,0,0,.053,.054,'#f8d981','#ad662f',.01);plate(c,'M-.018 -.019H.018V.019H-.018Z','#955526',null)}
 if(k==='star')plate(c,'M0 -.087L.025 -.024 .088 -.02 .041 .02 .051 .084 0 .044 -.051 .084 -.041 .02 -.088 -.02 -.025 -.024Z',paper,ink,.014);
 if(k==='silver'){plate(c,'M0 -.061L.06 0 0 .098 -.06 0Z','#b7d5e8');plate(c,'M0 -.061L.038 .004 0 .067Z','#fff',null)}
 c.restore();
}
function bracelet(c,k){
 if(k==='beads'||k==='pearl'){
   for(let i=-2;i<=2;i++)oval(c,i*.036,.008*(2-i*i),.024,.027,k==='pearl'?paper:i?'#ac6242':gold,ink,.009);
 }else if(k==='thread'){
   plate(c,'M-.075 -.025L.076 .014M-.068 .023L.075 -.02M.058 .015Q.099 .045 .068 .092',null,'#b2233b',.024);
   oval(c,0,0,.021,.023,gold,ink,.008);
 }else{
   const col={jade:'#33b493',gold:'#ffcc62',silver:'#cedbeb',leather:'#6e382a'}[k];
   const w=k==='leather'?.051:.033;
   for(const shift of k==='silver'||k==='gold'?[-.027,.027]:[0]){
     c.save();c.translate(0,shift);
     plate(c,'M-.08 -'+w+' Q0 -.011 .08 -'+w+' L.082 '+w+' Q0 '+(w+.031)+' -.082 '+w+'Z',col,ink,.013);
     plate(c,'M-.057 -.01L-.025 -.005',null,paper,.011);
     if(k==='leather')plate(c,'M-.036 -.022H.035V.043H-.036Z',gold,ink,.01);
     c.restore();
   }
 }
}
function wrist(c,D,spec,hands,side,pose,foot,draw){
 // The wrist lies on the same quadratic curve as the moving stick arm.
 const arm=(side===1?'armR':'armL'),a=pose?.[arm]||spec.pose?.[arm];
 const bend=a?.[2]??-.12*side,by=a?.[3]||0;
 const w=spec.bodyW||({fat:1.2,thin:.6,normal:.8})[spec.build]||.8;
 const [x,y]=hands[side].map(v=>v/D),dx=side*w*.4-x,dy=.66-(foot||spec.foot||2.68)-y;
 const u=Math.min(.45,.143/Math.max(.08,Math.hypot(dx+2*bend,dy+2*by)));
 c.save();c.scale(D,D);
 c.translate(x+u*dx+2*u*(1-u)*bend,y+u*dy+2*u*(1-u)*by);
 c.rotate(Math.atan2(-dy-2*(1-2*u)*by,-dx-2*(1-2*u)*bend)-Math.PI/2);draw();c.restore();
}
export function dress(spec,e,profileStyle,st){
 const h=e.hair&&e.hair!=='original'?e.hair:({scholar:'bun',student:'spike',elder:'grey',artist:'curtain',clerk:'neat'})[e.person];
 styleHair(spec,h,e.hairColor,e.hat&&e.hat!=='original');
 if(e.hat&&e.hat!=='original'){
   const hair=spec.hairTop;
   spec.hairTop=(c,D,K,backView)=>{hair?.(c,D,K,backView);c.save();c.scale(D,D);hat(c,e.hat);c.restore()};
 }
 if(e.glasses||e.earrings){
   const draw=spec.headOver;
   spec.headOver=(c,D,K)=>{draw?.(c,D,K);c.save();c.scale(D,D);jewels(c,e);c.restore()};
 }
 if([e.watch,e.bracelet].some(k=>k&&k!=='original')){
   const draw=spec.propBehind;
   spec.propBehind=(c,D,hands,K,ben)=>{
     draw?.(c,D,hands,K,ben);if(ben===1)return;
     if(e.watch&&e.watch!=='original')wrist(c,D,spec,hands,-1,st?.pose,st?.foot,()=>watch(c,e.watch));
     if(e.bracelet&&e.bracelet!=='original')wrist(c,D,spec,hands,1,st?.pose,st?.foot,()=>bracelet(c,e.bracelet));
   };
 }
 if(profileStyle||(e.shirt&&e.shirt!=='original'))spec.clothesOver=spec.clothesBackOver=undefined;
 const k=e.pants;
 if(k&&k!=='original')for(const slot of ['clothesOver','clothesBackOver']){
   const orig=spec[slot];
   spec[slot]=(c,D,x,y,w,h,K)=>{
     orig?.(c,D,x,y,w,h,K);
     c.save();c.translate(0,y+h-.162*D);c.scale(D,D);
     trousers(c,k,e.pantsColor||fabric('pants',k),slot==='clothesBackOver');
     c.restore();
   };
 }
 applyLayers(spec,e,profileStyle);
 if(e.necklace&&e.necklace!=='original'){
   const prev=spec.clothesOver;
   spec.clothesOver=(c,D,x,y,w,h,K)=>{
     prev?.(c,D,x,y,w,h,K);
     c.save();c.translate(0,y);c.scale(D,D);necklace(c,e.necklace);c.restore();
   };
 }
}
// Miniatures render on an isolated copy. No live actor or shot is mutated.
export function swatch(kit,base,e,slot,apply){
 const c=document.createElement('canvas');c.width=256;c.height=204;
 const full=slot==='turnFront'||slot==='turnBack';
 if(full){c.width=420;c.height=832}
 if(slot==='outfit'||slot==='side'){c.width=176;c.height=258}
 const g=c.getContext('2d'),hero={spec:{...base}};
 if(slot==='watch'||slot==='bracelet'){
   g.translate(128,102);g.scale(740,740);g.rotate(-.36);
   plate(g,'M0 -.22V.22',null,ink,.055);
   if(e[slot]&&e[slot]!=='original')(slot==='watch'?watch:bracelet)(g,e[slot]);
   return c;
 }
 apply(hero,base,e);
 const [D,center]=({shirt:[176,1.79],middle:[170,1.77],outer:[157,1.73],pants:newBottoms[e.pants]?[114,.746]:[170,1.089],person:[85,2.04],outfit:[68,1.722],side:[68,1.722],turnFront:[217,1.722],turnBack:[217,1.722],action:[66,1.73],necklace:[292,1.956],hair:[120,2.76]})[slot]||[131,2.74];
 const st=hero.spec;
 kit.drawCharacter(g,st,{x:c.width/2,y:c.height/2+D*(center+(st.foot||2.68)-2.68),D,back:slot==='side'||slot==='turnBack',expr:e.mood==='original'?'neutral':e.mood||'neutral',anim:{shoes:st.shoes},shadow:false});
 return c;
}
