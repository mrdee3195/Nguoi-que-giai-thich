// Fitted one-piece dresses and blouses. Bodices use torso coordinates.
// Hems are in hip space, and sleeves track the animated arm Bézier.
import {tone,dresses,shirtCuts,jackets} from './tailor.js';
import {waistFit,hipPanel} from './fit.js';
import {xuongTay,ong,vaiX} from './ong14.js';
const ink='#292533',cream='#fff8e9',navy='#24263d';
function paint(c,d,fill,edge,width=.008){
 const p=typeof d==='string'?new Path2D(d):d;
 if(fill){c.fillStyle=fill;c.fill(p)}
 if(edge){c.strokeStyle=edge;c.lineWidth=width;c.stroke(p)}
 return p;
}
function grad(c,a,b,colors){
 const g=c.createLinearGradient(a,0,b,0);
 colors.forEach((v,i)=>g.addColorStop(i/(colors.length-1),v));return g;
}
function silk(c,color,r=.42){
 return grad(c,-r,r,[tone(color,-.19),tone(color,.065),color,tone(color,.115),tone(color,-.18)]);
}
function dot(c,x,y,r,color,edge=ink){
 const p=new Path2D();p.arc(x,y,r,0,Math.PI*2);paint(c,p,color,edge,.0035);
 const h=new Path2D();h.arc(x-r*.29,y-r*.34,r*.27,0,Math.PI*2);paint(c,h,'#ffffffad');
}
function pair(c,fn){
 for(const s of [-1,1]){c.save();c.scale(s,1);fn(s);c.restore()}
}
function bow(c,x,y,size,col){
 c.save();c.translate(x,y);c.scale(size,size);
 pair(c,()=>{
   paint(c,'M0 0 Q.54 -.4 1 -.24 L.94 .22 Q.66 .32 0 .05Z',silk(c,col,1),tone(col,-.25),.04);
   paint(c,'M.15 0 Q.52 -.11 .78 -.036 Q.35 .04 .16 .12Z',tone(col,-.135));
 });
 paint(c,'M-.16 -.135 Q0 -.2 .17 -.13 L.14 .15 H-.15Z',tone(col,-.065),tone(col,-.28),.025);c.restore();
}
function collar(c,kind,col){
 const navyStyle=kind==='navyPleat',lace=kind==='laceBow';
 pair(c,()=>{
   const leaf=lace?'M0 .203 Q.125 .173 .28 .175 Q.37 .274 .202 .331 Q.06 .352 0 .203Z':
    navyStyle?'M.01 .19 L.285 .164 Q.376 .241 .227 .345 Q.13 .356 .01 .19Z':
    'M.016 .204 L.235 .127 L.342 .22 L.164 .342Z';
   c.save();c.translate(0,.014);paint(c,leaf,'#1f132c37');c.restore();
   paint(c,leaf,silk(c,col),navyStyle?cream:tone(col,-.31),navyStyle?.013:.007);
   if(lace)for(let i=0;i<8;i++){
     const t=i/7;dot(c,.064+.215*t,.284+.039*Math.sin(t*Math.PI),.011,cream,'#c0a488');
   }
 });
}
export function officeBody(c,k,col,back){
 const deep=tone(col,-.28),light=tone(col,.33);
 c.lineCap=c.lineJoin='round';
 c.fillStyle=silk(c,col);c.fillRect(-.68,0,1.36,1.06);
 const sky=k==='skyStripe',dark=k==='knotShoulder',polo=k==='navyPleat',lace=k==='laceBow';
 if(sky)for(let i=-24;i<=24;i++)paint(c,'M'+i*.024+' 0v1',null,'#ffffff8a',.006);
 pair(c,()=>{
   paint(c,'M.268 .344 Q.174 .572 .223 .982',null,deep+'70',.006);
   paint(c,'M.285 .344 Q.201 .585 .24 .954',null,light+'5a',.005);
 });
 if(back){
   paint(c,'M0 .18V.96',null,deep,.006);
   if(sky)paint(c,'M-.53 .125 H.53 V.54 Q0 .67 -.53 .54Z',silk(c,'#f5ebd7'),'#baab99');
   return;
 }
 if(dark){
   paint(c,'M-.29 .126 L.328 .34 Q.33 .185 .402 .105Z','#fff8eb');
   for(let i=0;i<4;i++){
     c.save();c.translate(.184,.328);c.rotate(-.32-i*.245);
     paint(c,'M0 0 Q-.25 .097 -.56 .036 Q-.245 .159 0 .053Z',grad(c,-.56,0,['#18182100','#ffffff09','#ffffff14','#0d0b14']));
     c.restore();
   }
   c.save();c.translate(-.082,-.019);
   paint(c,'M.242 .335 Q.302 .27 .455 .227 Q.353 .331 .438 .425 Q.281 .454 .242 .335Z',silk(c,col,.55),'#0f0d18');
   paint(c,'M.196 .318 L.274 .294 Q.359 .409 .363 .575 Q.315 .491 .196 .318Z',grad(c,.19,.35,[col,'#48454f','#100f16']),ink);
   c.restore();
   return;
 }
 const end=polo?.56:.936;
 paint(c,'M-.044 .19 H.044 V'+end+' H-.044Z',silk(c,col,.06),deep+'9a',.006);
 if(!sky&&k!=='ivoryMidi'){
   for(const y of polo?[.299,.399,.499]:[.581,.713])dot(c,0,y,.019,polo?'#353443':cream,deep);
 }
 collar(c,k,col);
 if(lace){
   for(const y of [.357,.433,.509])bow(c,0,y,.138,cream);
   paint(c,'M-.023 .51L-.082 .685L-.035 .651L0 .68L.014 .51Z',cream,deep,.004);
 }else if(polo){
   // Small stitched floral motif.
   for(let i=0;i<5;i++)dot(c,.233+.029*Math.sin(i*1.257),.452+.022*Math.cos(i*1.257),.014,cream,navy);
   dot(c,.233,.452,.011,'#c8a267');
 }else if(sky){
   for(const y of [.6,.74])dot(c,0,y,.014,cream,deep);
   const wool='#f8eedb';
   pair(c,()=>{
     paint(c,'M.452 .138 Q.307 .34 0 .325 L.013 .435 Q.34 .432 .49 .292Z',silk(c,wool),'#b6aa9c');
     paint(c,'M.051 .402 Q.255 .39 .43 .287',null,'#fff9ee',.011);
   });
   for(const [x,y,a] of [[-.107,.362,.19],[.014,.355,-.113]]){
     c.save();c.translate(x,y);c.rotate(a);
     paint(c,'M-.058 0H.062L.075 .308H-.061Z',silk(c,wool,.082),'#c7b7a0');
     for(let i=-3;i<=3;i++)paint(c,'M'+i*.016+' .261v.04',null,'#bdad96',.004);
     c.restore();
   }
   paint(c,'M-.13 .3 Q-.042 .255 .056 .325 L.032 .428 Q-.084 .495 -.13 .3Z',silk(c,wool,.143),'#c8b89e');
 }
}
function belt(c,fit,k,back){
 const dark=k==='knotShoulder',polo=k==='navyPleat',lace=k==='laceBow';
 const base=dark?'#946142':polo?navy:lace?'#f5ecda':'#22222a';
 const row=(p,v,dir)=>{
   for(let i=0;i<=20;i++){
     const a=fit.at(dir*(i/10-1),v);
     if(i===0&&dir===1)p.moveTo(...a);else p.lineTo(...a);
   }
 };
 const band=new Path2D();row(band,.04,1);row(band,lace?1.09:.79,-1);band.closePath();
 paint(c,band,silk(c,base),tone(base,-.3),.007);
 if(lace){
   for(let i=-11;i<=11;i++)dot(c,...fit.at(i/12,.54),.013,cream,'#cebea9');
   return;
 }
 if(back)return;
 c.save();c.translate(...fit.at(0,.42));c.rotate(fit.tilt);
 if(polo)bow(c,0,0,.115,'#30314a');
 else{
   for(let j=0;j<6;j++)dot(c,.024*Math.cos(j*Math.PI/3),.024*Math.sin(j*Math.PI/3),.013,'#c6944c','#765234');
   dot(c,0,0,.018,'#ffedb8','#af763b');
 }
 c.restore();
}
export function officeHem(c,k,col,back,st,spec,w,h,D){
 const cut=dresses[k],peplum=k==='knotShoulder';
 if(!cut&&!peplum)return;
 const pose={...spec.pose,...st?.pose},a=st?.anim||{},bend=(pose.bend||0)+(a.bend||0);
 const fit=waistFit(w/D,h/D,window.StickKit.BUILD[spec.build||'normal'].belly,bend);
 c.save();c.translate(0,h-.12*D);c.rotate(-bend);c.scale(D,D);
 hipPanel(c,fit,col);
 const l=a.footL??-(a.stepX||0),r=a.footR??(a.stepX||0);
 const reach=Math.max(.275,(st?.foot||spec.foot||2.68)-(h/D+.3)+.076);
 const len=peplum?.212:Math.min(cut.length*(1-.38*Math.max(0,1.23-reach)),reach-.085);
 const width=(peplum?.405:cut.radius)*(.27+.73*fit.scale)+(peplum?0:.095*Math.abs(l-r));
 const sway=peplum?0:.27*(l+r)+.32*((a.liftR||0)-(a.liftL||0))-.32*((pose.legL||0)+(pose.legR||0));
 const at=(u,t)=>{
   const start=fit.at(u,peplum?-.16:.26);
   const span=(u<0?-1:1)*Math.abs(u)*(fit.sides[u<0?-1:1]+.026*fit.scale);
   const x=t<.23?start[0]+(span-start[0])*t/.23:span+(width*u-span)*(t-.23)/.77;
   const y=start[1]*(1-t)+(len+(peplum?.068:.034)*(1-u*u)-.09*u*sway)*t;
   return [x+sway*t*t,y];
 };
 const line=(p,t,dir)=>{
   for(let i=0;i<=36;i++){
     const a=at(dir*(i/18-1),t);
     if(!i&&dir===1)p.moveTo(...a);else p.lineTo(...a);
   }
 };
 const border=new Path2D();line(border,0,1);
 for(let j=1;j<24;j++)border.lineTo(...at(1,j/24));
 line(border,1,-1);
 for(let j=23;j>=0;j--)border.lineTo(...at(-1,j/24));
 border.closePath();
 const pleat=k==='navyPleat',lace=k==='laceBow';
 if(pleat)for(let i=-30;i<=30;i++)dot(c,...at(i/30,1.004),.022,cream,'#b7ae9e');
 paint(c,border,silk(c,col,width),ink,.014);
 c.save();c.clip(border);
 const n=pleat?12:peplum?1:6;
 for(let i=1;i<n;i++){
   const u=2*i/n-1,sign=u>0?1:-1;
   const fold=new Path2D();
   fold.moveTo(...at(u,.02));fold.lineTo(...at(u,1));
   fold.lineTo(...at(u-.115*sign,1));fold.lineTo(...at(u-.038*sign,.02));fold.closePath();
   const g=c.createLinearGradient(...at(u,.56),...at(u-.115*sign,.56));
   g.addColorStop(0,pleat?'#06051a95':'#301b301c');g.addColorStop(1,'#ffffff00');
   paint(c,fold,g);
   const edge=new Path2D();edge.moveTo(...at(u,.037));edge.lineTo(...at(u,1));
   paint(c,edge,null,pleat?'#ffffff36':'#ffffff5e',pleat?.007:.004);
 }
 if(lace){
   for(let j=1;j<10;j++)for(let i=-8;i<=8;i++){
     const v=(i+.5*(j%2))/9;
     const [x,y]=at(v,j/10);
     for(let r=0;r<5;r++){
       const p=new Path2D();p.ellipse(x+.016*Math.sin(1.257*r),y+.016*Math.cos(1.257*r),.013,.008,-r*1.257,0,2*Math.PI);
       paint(c,p,'#fffaf268','#b29d7a40',.003);
     }
   }
   for(let i=-21;i<=21;i++)dot(c,...at(i/21,.905),.014,cream,'#d8cbb7');
 }
 const edge=new Path2D();line(edge,.966,1);
 paint(c,edge,null,tone(col,-.22),.004);
 c.restore();belt(c,fit,k,back);c.restore();
}
export function officeSleeves(c,D,hands,k,col,st,spec,shoulder,ben){
 const jacket=jackets[k],tailored=jacket||shirtCuts[k];
 const long=k==='ivoryMidi'||k==='shirtLong'||k==='poloLong'||jacket,rolled=k==='skyStripe'||k==='shirtRoll',polo=k==='navyPleat'||k.startsWith('polo');
 const xg=st?.anim?.xoay||0;
 for(const side of [-1,1]){
   if(ben&&side!==ben)continue;
   const arm=side<0?'armL':'armR';
   const bend=(st?.pose?.[arm]||spec.pose?.[arm])?.[2]??-.12*side;
   const by=(st?.pose?.[arm]||spec.pose?.[arm])?.[3]||0;
   const x=vaiX(side,shoulder.w/D,xg),y=shoulder.y/D+.36;
   const dx=hands[side][0]/D-x,dy=hands[side][1]/D-y;
   const len=Math.hypot(dx,dy),end=long?Math.min(.93,Math.max(.3,1-(tailored?.168:.078)/Math.max(.12,len))):rolled?(k==='shirtRoll'?.535:.656):Math.min(.45,.168/Math.max(.1,len));
   // Tay áo dài theo chiều dài thật của cánh tay, nên gập khuỷu thì cổ tay áo vẫn nằm đúng cổ tay.
   const x14=spec.khop14&&xuongTay(spec,[x,y],[dx,dy],bend,by);
   const den=x14&&(long?Math.max(x14.L*.45,x14.L-(tailored?.168:.078)):rolled?x14.L*end:.168);
   const at=(s,t)=>{
     if(x14)return ong(x14,t*den,s*(.101-(long?.044:rolled?.022:.011)*t));
     const a=t*end,tx=dx+2*bend*(1-2*a),ty=dy+2*by*(1-2*a),mag=Math.max(.04,Math.hypot(tx,ty));
     const r=.101-(long?.044:rolled?.022:.011)*t;
     return [x+dx*a+2*bend*a*(1-a)+s*r*ty/mag,y+dy*a+2*by*a*(1-a)-s*r*tx/mag];
   };
   c.save();c.scale(D,D);c.lineJoin='round';
   const p=new Path2D();p.moveTo(...at(-1,0));
   if(tailored){
     const tx=dx+2*bend,ty=dy+2*by,mag=Math.max(.045,Math.hypot(tx,ty));
     p.quadraticCurveTo(x-.151*tx/mag,y-.151*ty/mag,...at(1,0));
   }else p.quadraticCurveTo(x,y-.151,...at(1,0));
   for(let i=1;i<=16;i++)p.lineTo(...at(1,i/16));
   p.quadraticCurveTo(...at(0,1.061),...at(-1,1));
   for(let i=15;i>=0;i--)p.lineTo(...at(-1,i/16));
   p.closePath();
   const g=c.createLinearGradient(...at(-1,.4),...at(1,.4));
   g.addColorStop(0,tone(col,-.22));g.addColorStop(.51,tone(col,.12));g.addColorStop(1,tone(col,-.14));
   paint(c,p,g,tone(col,-.37),.009);
   if(jacket&&col==='#88898d'){
     // Bind the check to the sleeve's length and curve rather than the canvas.
     c.save();c.clip(p);
     for(const [shift,color,w] of [[0,'#2222328a',.006],[.012,'#faf8e990',.004],[-.015,'#27272c68',.003]]){
       const grid=new Path2D();
       for(let j=-1;j<=1;j++){
         const u=j*.87+shift*10;
         grid.moveTo(...at(u,-.3));
         for(let n=-5;n<=20;n++)grid.lineTo(...at(u,n/20));
       }
       for(let j=-1;j<=6;j++){
         const v=j/6+shift*1.85;grid.moveTo(...at(-1.2,v));grid.lineTo(...at(1.2,v));
       }
       paint(c,grid,null,color,w);
     }
     c.restore();
   }
   if(tailored){
     c.save();c.clip(p);
     const bar=(t,color,width)=>{
       const band=new Path2D();band.moveTo(...at(-1,t));band.quadraticCurveTo(...at(0,t+.035),...at(1,t));
       paint(c,band,null,color,width);
     };
     const edge=tone(col,-.36);
     if(long||rolled){
       bar(.913,rolled?tone(col,.28):tone(col,.075),rolled?.081:.073);
       bar(rolled?.81:.85,edge,.008);bar(.86,tone(col,.34),.004);
       if(rolled)bar(.91,edge,.006);
       if(!polo)for(let i=0;i<(jacket?3:1);i++)dot(c,...at(.49*side,.926-i*.059),.011,jacket?'#ad9168':cream,edge);
       if(long)bar(.56,'#261b2925',.012);
     }else if(polo)bar(.808,cream,.008);
     c.restore();
   }
   if(k==='skyStripe'){
     c.save();c.clip(p);
     for(let j=-5;j<=5;j++){
       const stripe=new Path2D();stripe.moveTo(...at(j/6,0));
       for(let t=1;t<9;t++)stripe.lineTo(...at(j/6,t/8));
       paint(c,stripe,null,'#ffffff70',.005);
     }
     c.restore();
   }
   const rim=new Path2D();rim.moveTo(...at(-1,.946));rim.quadraticCurveTo(...at(0,1.01),...at(1,.946));
   paint(c,rim,null,polo||k==='laceBow'?cream:tone(col,-.22),rolled?.029:.012);
   if(k==='laceBow')for(let j=-4;j<=4;j++)dot(c,...at(j/5,.932),.009,cream,'#d4c3af');
   c.restore();
 }
}

// Fine double checks are clipped to each panel, including the moving sleeve.
function checks(c,p,dx,dy){
 c.save();c.clip(p);
 for(let i=-16;i<=19;i++){
   for(const [shift,col,w] of [[0,'#2222328a',.006],[.012,'#faf8e990',.004],[-.015,'#27272c68',.003]]){
     const g=new Path2D();g.moveTo(i*dx+shift,-2);g.lineTo(i*dx+shift,2);
     g.moveTo(-2,i*dy+shift);g.lineTo(2,i*dy+shift);paint(c,g,null,col,w);
   }
 }
 c.restore();
}
export function jacketBody(c,k,col,back){
 const dbl=k==='suitDouble',fitted=k==='cityWomen',crop=k==='cropWomen';
 const open=fitted||k==='cityMen',plaid=col==='#88898d';
 const tail=crop?.807:fitted?1.086:k==='cityMen'?1.045:.992;
 const edge=tone(col,-.49),lit=tone(col,.27);
 const waist=fitted?.363:crop?.464:.427;
 c.lineJoin=c.lineCap='round';
 if(back){
   const panel=paint(c,'M-.47 .322Q-.46 .158 -.218 .133H.218Q.46 .158 .47 .322L.444 .677L.51 '+tail+'H-.51L-.444 .677Z',silk(c,col),ink,.015);
   if(plaid)checks(c,panel,.118,.086);
   paint(c,'M0 .186V'+tail,null,edge,.007);
   paint(c,'M-.224 .147Q0 .301 .224 .147L.249 .213Q0 .336 -.249 .213Z',silk(c,col),edge);
   return;
 }
 for(const side of [-1,1]){
   c.save();c.scale(side,1);
   const cross=dbl?-.184:open?.121:crop?-.02:-.038;
   const lapel=dbl?.396:crop?.291:.338;
   const base='M.226 .097 Q.492 .143 .492 .296 Q.477 .516 '+waist+' .693 L.522 '+tail;
   const tip=open?' L.174 '+(tail-.028)+' Q.093 '+(tail-.036)+' .126 .668':
    ' H'+(cross+.044)+' Q'+cross+' '+tail+' '+cross+' '+(tail-.097)+' V.642';
   const shape=paint(c,base+tip+' L.22 .157Z',silk(c,col,.52),ink,.014);
   if(plaid)checks(c,shape,.118,.086);
   const y=tail-.197;
   if(!crop){
     const welt='M.213 '+y+' l.209 -.037 .009 .052 -.216 .035Z';
     paint(c,welt,tone(col,-.09),edge,.006);
     paint(c,'M.219 '+(y+.009)+'l.193 -.033',null,lit,.004);
   }
   if(side===1&&!crop){
     paint(c,'M.242 .399L.28 .354 .309 .377 .349 .345 .382 .38Z',col==='#f5f3ed'?'#6d5048':cream,edge,.004);
     paint(c,'M.212 .393L.409 .362 .41 .391 .217 .421Z',silk(c,col),edge,.005);
   }
   const peak=dbl?'L.408 .224L.294 .207':'L'+lapel+' .306L.228 .266L.316 .238';
   const flap='M.196 .119 L'+cross+' .65 '+peak+' L.261 .131Z';
   c.save();c.translate(.012,.012);paint(c,flap,'#0c0b1d54');c.restore();
   const leaf=paint(c,flap,grad(c,.035,.342,[tone(col,-.24),tone(col,.127),col]),edge,.008);
   if(plaid){c.save();checks(c,leaf,.116,.086);c.restore()}
   paint(c,'M.194 .165L'+(cross+.016)+' .612',null,lit,.005);
   c.restore();
 }
 const buttons=dbl?[-.119,.119]:open?[.159]:[0];
 for(const x of buttons)for(const y of (dbl?[.565,.697,.829]:crop?[.683]:open?[.679]:[.665,.802])){
   dot(c,x,y,.024,dbl||crop?'#c69b5f':col==='#f5f3ed'?'#715447':'#292630','#15131d');
   dot(c,x+.003,y,.006,'#16131c',lit);
 }
}
