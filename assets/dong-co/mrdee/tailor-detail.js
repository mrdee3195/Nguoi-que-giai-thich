// Detail pass for the Studio wardrobe. All paths live in the actor's local frame.
// The archive keeps its own drawing callbacks for shots with no wardrobe edits.
import {fabric,tone,newBottoms,dresses,officeShirts,shirtCuts,jackets} from './tailor.js';
import {officeBody,officeHem,officeSleeves,jacketBody} from './office.js';
import {drawBottom} from './bottoms.js';
import {xuongTay,xuongChan,muc,uon,hongX,vaiX,thuTu,dayChan} from './ong14.js';
import {waistFit,waistband,hipPanel,drawNeck,drawWrist,wristFrame} from './fit.js';

const ink='#251f2c',white='#fff1cf',gold='#e1b167';
const pathCache=new Map();
function path(d){
 if(!pathCache.has(d))pathCache.set(d,new Path2D(d));
 return pathCache.get(d);
}
function draw(c,d,fill,stroke=ink,width=.012){
 const p=path(d);c.lineJoin=c.lineCap='round';
 if(fill){c.fillStyle=fill;c.fill(p)}
 if(stroke){c.strokeStyle=stroke;c.lineWidth=width;c.stroke(p)}
 return p;
}
function seam(c,d,color='#ffefce99',w=.012){draw(c,d,null,color,w)}
function pair(c,fn,tt=[-1,1]){
 for(const side of tt){c.save();c.scale(side,1);fn(side);c.restore()}
}
function cloth(c,base){
 const g=c.createLinearGradient(-.34,0,.56,.13);
 g.addColorStop(0,tone(base,-.18));g.addColorStop(.43,base);g.addColorStop(.76,tone(base,.1));g.addColorStop(1,tone(base,-.22));
 return g;
}

// Seamless tiles, precomputed once. Broad, low-contrast yarns avoid a screen-
// space noise pattern crawling across the chest during a move or a zoom.
const tiles=new Map();
const family=k=>['denim','jean','cuff'].includes(k)?'twill':
 ['turtle','knit','argyle','scarf','cardigan','hood','hoodie','jogger'].includes(k)?'rib':
 ['leather','parka','bomber','sport','jersey'].includes(k)?'satin':'cotton';
function tile(type){
 if(tiles.has(type))return tiles.get(type);
 const t=document.createElement('canvas');t.width=t.height=96;
 const g=t.getContext('2d');
 for(let i=-96;i<=192;i+=12){
   const stripe=(x,y,dx,dy,w,color)=>{
     g.beginPath();g.moveTo(x,y);g.lineTo(x+dx,y+dy);g.strokeStyle=color;g.lineWidth=w;g.stroke();
   };
   if(type==='twill'){
     stripe(i,0,-96,96,4,'#170d2890');stripe(i+4,0,-96,96,2,'#fff9eccc');
   }else if(type==='rib'){
     stripe(i,0,0,96,4,'#1e112c88');stripe(i+4,0,0,96,3,'#fff5e59c');
   }else{
     stripe(i,0,0,96,3,'#1b102753');stripe(0,i,96,0,3,'#fff6e487');
   }
 }
 tiles.set(type,t);return t;
}
function weave(c,k,bounds){
 const type=family(k);
 if(type==='satin')return;
 c.save();if(bounds)c.clip(bounds);
 const p=c.createPattern(tile(type),'repeat');
 const {a,b,c:xy,d}=c.getTransform(),aspect=Math.hypot(a,b)/(Math.hypot(xy,d)||1);
 const step=type==='rib'?.0018:.0012;
 p.setTransform(new DOMMatrix().scale(step,step*aspect));
 c.globalAlpha*=type==='cotton'?.068:.10;
 c.fillStyle=p;c.fillRect(-.6,-.1,1.2,1.3);c.restore();
}
function shade(c,k,base,bounds){
 c.save();if(bounds)c.clip(bounds);
 const g=c.createLinearGradient(-.44,.12,.48,.02);
 const stops=family(k)==='satin'?
   [[0,'#180e3045'],[.22,'#fbf7e329'],[.52,'#180e301c'],[.82,'#fff6da43'],[1,'#1c0c2855']]:
   [[0,'#1a163036'],[.32,'#d5c9c103'],[.69,'#fff5e214'],[1,'#12082438']];
 for(const [n,tint] of stops)g.addColorStop(n,tint);
 c.fillStyle=g;c.fillRect(-.58,0,1.16,1.18);
 pair(c,()=>{
   draw(c,'M.47 .52Q.398 .653 .252 .722Q.438 .674 .47 .52Z','#27132f20',null);
   draw(c,'M.45 .661Q.405 .777 .119 .85Q.334 .827 .45 .661Z','#16081e1a',null);
   seam(c,'M.424 .719Q.351 .808 .243 .821',tone(base,.43)+'38',.009);
 });
 weave(c,k);c.restore();
}
function raised(c,d,base,edge=tone(base,-.44),w=.009){
 c.save();c.translate(.004,.012);draw(c,d,'#1c0c294a',null);c.restore();
 return draw(c,d,cloth(c,base),edge,w);
}
function welt(c,d,base){
 seam(c,d,tone(base,-.55),.037);
 c.save();c.translate(0,-.007);seam(c,d,tone(base,.1),.022);c.restore();
 thread(c,d,tone(base,.5));
}
function thread(c,p,col,width=.0027){
 c.save();c.setLineDash([.009,.007]);seam(c,p,col,width);c.restore()
}
function dot(c,x,y,r=.018,fill=gold){
 c.save();c.translate(x,y);// Undo the torso aspect, keeping both the pose and the camera scale.
 const {a,b,c:xy,d}=c.getTransform();
 c.scale(1,Math.hypot(a,b)/(Math.hypot(xy,d)||1));
 const disc=(x,y,r,fill)=>{c.beginPath();c.arc(x,y,r,0,2*Math.PI);c.fillStyle=fill;c.fill()};
 r*=1.17;
 disc(.003,.005,r*1.16,'#1c151b50');disc(.001,.002,r*1.08,'#39252a');
 const g=c.createRadialGradient(-r*.37,-r*.45,0,0,0,r);
 g.addColorStop(0,'#fffde3');g.addColorStop(.4,fill);g.addColorStop(.87,tone(fill,-.34));g.addColorStop(1,tone(fill,-.6));
 disc(0,0,r,g);
 if(fill===white){
   disc(0,0,.70*r,'#d3bfa2');
   for(const side of [-1,1])disc(.32*r*side,0,r*.165,'#352829');
   c.beginPath();c.moveTo(-.30*r,0);c.lineTo(.30*r,0);c.lineWidth=.17*r;c.strokeStyle='#765c48';c.stroke();
 }else{
   disc(-.26*r,-.42*r,.19*r,'#fff6d4');
   c.beginPath();c.arc(0,0,r*.76,.32,2.74);c.strokeStyle='#ffe7a4';c.lineWidth=.08*r;c.stroke();
 }
 c.restore();
}
function fabricPanel(c,base,deep){
 const area=path('M0 .16Q.17 .18 .25 .138L.346 .273L.148 .41L.014 .25Z');
 c.save();c.translate(.009,.015);c.fillStyle='#1a132f48';c.fill(area);c.restore();
 const g=c.createLinearGradient(.01,.17,.28,.328);
 g.addColorStop(0,tone(base,-.5));g.addColorStop(.26,tone(base,-.09));g.addColorStop(.6,tone(base,.20));g.addColorStop(1,tone(base,-.14));
 c.fillStyle=g;c.fill(area);weave(c,'cotton',area);c.lineWidth=.007;c.strokeStyle=deep;c.stroke(area);
 seam(c,'M.023 .245L.149 .401L.336 .272',tone(base,.46),.004);
 thread(c,'M.031 .235L.151 .384L.325 .266',tone(base,-.37));
 seam(c,'M.019 .249Q.151 .157 .278 .217',tone(base,-.19),.006);
}
function knot(c,y){
 c.save();c.translate(0,y);
 const l='M.014 0C.041 -.023 .065 -.024 .098 -.013C.142 .002 .094 .019 .071 .007L.045 -.005Q.058 .025 .105 .018';
 pair(c,()=>{
   c.save();c.translate(.001,.005);seam(c,l,'#340d22a6',.019);c.restore();
   seam(c,l,'#60351c',.018);seam(c,l,'#d5a15c',.012);
   c.translate(0,-.003);seam(c,l,'#ffde96',.0035);
 });
 dot(c,0,0,.024);c.restore()
}
function chestPocket(c,x,y,base){
 c.save();c.translate(x,y);
 const p=raised(c,'M0 0H.19V.132L.096 .166 0 .132Z',tone(base,-.04));
 weave(c,'denim',p);
 thread(c,'M.014 .021V.124L.096 .15 .176 .124V.021','#fff3c8ba',.0038);
 raised(c,'M0 -.003H.19V.034L.096 .068 0 .034Z',tone(base,.12));
 thread(c,'M.01 .025L.096 .055 .18 .025','#ffe4ad',.003);
 dot(c,.096,.031,.014);c.restore();
}
function inner(c,k,base,back){
 const light=tone(base,.32),deep=tone(base,-.39);
 if(k==='striped'){
   c.fillStyle='#244465';for(let y=.305;y<1;y+=.134)c.fillRect(-.55,y,1.1,.05);
 }
 shade(c,k,base);
 thread(c,'M-.46 .932Q0 .959 .46 .932',light,.004);
 if(k==='jersey'){
   pair(c,()=>seam(c,'M.125 .08L.47 .459',white,.055));
   if(!back)draw(c,'M-.064 .455H.103L.015 .708H-.056L.034 .504H-.064Z',white,null);
 }
 if(back){
   const yoke='M-.42 .352Q0 .446 .42 .352';
   seam(c,yoke,deep,.01);
   thread(c,'M-.42 .341Q0 .435 .42 .341',light);
   if(['polo','collar','coat','turtle','mandarin','sailor','scarf'].includes(k)){
     raised(c,'M-.32 .103H.32V.27Q0 .339 -.32 .27Z',k==='scarf'?'#be553a':base);
     thread(c,'M-.32 .26Q0 .329 .32 .26',k==='mandarin'?gold:light);
   }
   if(k==='hoodie'){
     raised(c,'M-.395 .137Q0 .026 .395 .137Q.335 .441 0 .517Q-.335 .441 -.395 .137Z',base);
     thread(c,'M0 .213V.509',light,.005);
   }
   return;
 }
 if(k==='tee'||k==='striped'||k==='jersey'){
   seam(c,'M-.266 .105 Q-.217 .39 0 .353 Q.216 .39 .266 .105',deep,.054);
   seam(c,'M-.266 .101 Q-.217 .375 0 .342 Q.216 .375 .266 .101',white,.014);
   thread(c,'M-.268 .148Q-.209 .404 0 .386Q.209 .404 .268 .148',deep,.004);
   if(k==='tee'){
     raised(c,'M.116 .416H.291V.539L.2 .59 .116 .539Z',tone(base,.09));
     thread(c,'M.131 .447V.535L.201 .575 .276 .535V.447',light);
     seam(c,'M.126 .445H.283',deep);
   }
 }else if(['collar','polo','coat'].includes(k)){
   const end=k==='polo'?.53:.946;
   seam(c,'M0 .166V'+end,deep,.058);seam(c,'M0 .166V'+end,tone(base,.21),.041);
   pair(c,()=>{
     thread(c,'M.015 .30V'+end,tone(base,-.25),.0028);
     fabricPanel(c,base,deep);
   });
   for(let i=.353;i<end;i+=.145)dot(c,0,i,k==='coat'?.032:.02,k==='coat'?gold:white);
   if(k==='collar')chestPocket(c,.139,.449,base);
   if(k==='coat')pair(c,()=>welt(c,'M.163 .786L.365 .704',base));
 }else if(k==='wrap'||k==='sailor'){
   pair(c,()=>{
     raised(c,'M.365 .186L.223 .078 0 .315 0 .473Z',k==='sailor'?'#244369':light);
     thread(c,'M.332 .188L.009 .44',white,.004);
   });
   if(k==='wrap'){seam(c,'M.333 .149L-.44 .739',light,.105);seam(c,'M.327 .173L-.434 .749',deep,.014);
     thread(c,'M.331 .137L-.44 .72',deep,.004)}
   else{draw(c,'M0 .365L.121 .625 0 .704 -.118 .625Z','#aa4036');dot(c,0,.413,.052,'#e1594a')}
 }else if(k==='mandarin'){
   const collar='M-.298 .09L-.29 .255Q-.135 .311 -.027 .293L0 .253L.027 .293Q.135 .311 .29 .255L.298 .09Z';
   seam(c,'M0 .245V.975','#561329',.042);seam(c,'M0 .24V.975',tone(base,-.03),.034);
   seam(c,'M-.017 .24V.975',gold,.005);
   thread(c,'M.017 .24V.975','#ebaf8a',.0036);
   draw(c,collar,cloth(c,tone(base,-.22)),tone(base,-.58),.011);
   seam(c,'M-.289 .249Q-.135 .303 -.029 .286L0 .247L.029 .286Q.135 .303 .289 .249',gold,.007);
   thread(c,'M-.283 .239Q-.135 .287 -.047 .276M.047 .276Q.135 .287 .283 .239','#ffda9eaa');
   for(const y of [.344,.498,.652,.806])knot(c,y);
 }else if(k==='hoodie'){
   pair(c,()=>{
     raised(c,'M.015 .31Q.383 .318 .381 .157L.191 .064Z',light,deep);
     thread(c,'M.034 .3Q.38 .304 .37 .154',deep);
     dot(c,.105,.306,.018);
     seam(c,'M.105 .306V.522',white,.019);dot(c,.105,.53,.019,white);
   });
   raised(c,'M-.176 .649H.176L.306 .832Q0 .905 -.306 .832Z',tone(base,-.09));
   thread(c,'M-.29 .822Q0 .894 .29 .822',light,.004);
   seam(c,'M.174 .663L.263 .787 M-.174 .663L-.263 .787');
 }else if(k==='scarf'||k==='turtle'){
   if(k==='scarf')draw(c,'M.03 .208L.192 .198 .308 .731 .113 .796Z','#ba5241');
   const p=raised(c,'M-.341 .117Q0 .173 .341 .117L.337 .293Q0 .429 -.337 .293Z',k==='scarf'?'#d86442':tone(base,.13),deep);
   weave(c,k,p);thread(c,'M-.322 .286Q0 .412 .322 .286',k==='scarf'?white:light,.004);
   if(k==='scarf')for(let i=0;i<7;i++){
     c.save();c.translate(.12+i*.029,.79-i*.0094);seam(c,'M0 0L.01 .039','#b85435',.012);c.restore();
   }
   seam(c,'M-.297 .265Q0 .373 .297 .265',k==='scarf'?gold:base,.022);
 }
}
function middle(c,k,base,back){
 const deep=tone(base,-.36),light=tone(base,.32);
 if(k==='suspender'||k==='bib'){
   pair(c,()=>{
     const d=back?'M.23 .164L-.25 .899':'M.23 .164L.19 .9';
     seam(c,d,ink,.096);seam(c,d,base,.077);
     thread(c,d,light,.006);
     if(!back){
       raised(c,'M.163 .405H.258V.484H.163Z',gold);
       draw(c,'M.18 .42H.242V.466H.18Z',base,deep,.006);seam(c,'M.176 .45H.244',gold,.011);
     }
   });
   if(k==='bib'){
     const p=raised(c,'M-.413 .889L-.281 .464H.281L.413 .889Z',base);
     shade(c,k,base,p);thread(c,'M-.39 .875L-.269 .477H.269L.39 .875',light,.005);
     if(!back)pair(c,()=>dot(c,.209,.497,.021));
   }
   if(!back&&k==='bib')chestPocket(c,-.091,.542,deep);
   return;
 }
 const open=['hood','cardigan','denim'].includes(k);
 pair(c,()=>{
   const cut=back?'M0 .105H.436L.564 .936H0Z':open?
     'M.306 .082 L.138 .36 L.094 .919 H.524 V.151Z':'M.27 .088L0 .478V.887L.105 .961 .509 .88V.169Z';
   if(!back)seam(c,open?'M.303 .086L.13 .36L.088 .913':'M.27 .088L0 .478','#1c101d42',.048);
   const panel=draw(c,cut,cloth(c,base),deep,.012);
   c.clip(panel);
   shade(c,k,base);
   thread(c,'M0 .904L.49 .865',light,.004);
   if(k==='vest'&&!back){
     seam(c,'M.28 .1L.008 .481V.87',tone(base,.38),.006);
     thread(c,'M.297 .102L.025 .493V.86',tone(base,.34));
   }
   if(k==='argyle')for(let i=0;i<3;i++)for(let j=0;j<2;j++){
     c.save();c.translate(i*.18,j*.24+.578);
     draw(c,'M0 -.12L.09 0 0 .12 -.09 0Z',(i+j)%2?deep:'#eac396',null);
     c.restore();
   }
   if(back){
     welt(c,'M0 .335H.46',base);
     if(k==='hood')raised(c,'M0 .127L.391 .12Q.345 .441 0 .508Z',base);
     return;
   }
   if(k==='knit'||k==='argyle'){
     seam(c,'M0 .48L.28 .101',deep,.084);seam(c,'M0 .481L.28 .104',white,.025);
     seam(c,'M0 .831H.51',light,.054);
     thread(c,'M.012 .497L.298 .104',light,.005);
     thread(c,'M0 .875H.51',deep,.004);
   }else if(open){
     const d='M.292 .107L.141 .364 .094 .912';
     seam(c,d,deep,.066);seam(c,d,light,.018);
     thread(c,'M.324 .107L.181 .37 .131 .905',k==='denim'?white:light,.004);
     if(k==='hood')thread(c,d,ink,.009);
     if(k==='denim')chestPocket(c,.174,.431,base);
     if(k==='hood'){seam(c,'M.21 .288V.508',white,.022);dot(c,.21,.515,.017,white)}
     if(k==='cardigan')welt(c,'M.208 .677H.42',base);
   }else welt(c,'M.128 .683L.335 .644',base);
 });
 if(!back&&k==='vest')for(const y of [.541,.676,.811])dot(c,0,y,.023);
 if(!back&&k==='cardigan')for(const y of [.467,.606,.745])dot(c,.151,y,.025,white);
}
function cover(c,k,base,back,layered){
 const light=tone(base,.22),deep=tone(base,-.36);
 const long=k==='trench'||k==='haori',tail=long?1.139:.932;
 const lapel=['blazer','trench','leather'].includes(k);
 if(back){
   const backPanel=draw(c,'M-.452 .285Q-.235 -.03 .235 .079Q.405 .131 .45 .285L.49 '+tail+'H-.49Z',cloth(c,base),ink,.029);
   shade(c,k,base,backPanel);
   thread(c,'M-.414 .318Q0 .407 .414 .318',light,.004);
   if(k==='parka')for(let i=0;i<4;i++){
     c.save();c.translate(0,.388+i*.133);welt(c,'M-.44 0Q0 .05 .44 0',base);c.restore();
   }
   seam(c,'M-.414 .329Q0 .418 .414 .329',deep,.02);seam(c,'M0 .372V'+tail,deep);
 }
 pair(c,side=>{
   c.save();c.scale(layered?1.035:1,1);
   if(!back){
     const edge=layered?.205:.145;
     const d='M.236 .107Q.486 .118 .491 .334L.532 '+tail+'L'+edge+' '+(tail-.025)+'Q'+(edge-.045)+' .598 .239 .313Z';
     seam(c,'M.239 .255Q'+(edge-.059)+' .559 '+(edge-.014)+' '+(tail-.034),'#1b101f4a',.043);
     const p=draw(c,d,cloth(c,base),ink,.016);
     c.save();c.clip(p);
     shade(c,k,base);
     thread(c,'M.205 '+(tail-.046)+'L.512 '+(tail-.026),light,.004);
     seam(c,'M.49 .277Q.373 .375 .444 .757','#170f232b',.072);
     if(k==='parka')for(let i=0;i<5;i++){
       c.save();c.translate(0,i*.14+.26);seam(c,'M.15 0Q.344 .061 .536 0',deep,.023);seam(c,'M.15 .025Q.344 .084 .536 .025',light,.016);c.restore();
     }
     if(k==='bomber'||k==='varsity'){
       seam(c,'M0 .88H.58',deep,.09);seam(c,'M0 .88H.58',white,.018);
     }
     if(k==='jean'){
       welt(c,'M.22 .344H.53',base);
       thread(c,'M.25 .157L.219 .919M.259 .157L.228 .919','#f1c582',.0045);
       chestPocket(c,.248,.381,base);
     }
     if(k==='varsity'&&side===1){
       draw(c,'M.258 .389H.318L.36 .492 .404 .389H.457L.391 .548H.333Z',white,deep);
     }
     if(k==='leather'){
       welt(c,'M.242 .695L.42 .543',base);
       thread(c,'M.242 .695L.42 .543','#d7c2af',.012);dot(c,.267,.675,.014,white);
     }
     else if(k!=='parka'&&k!=='haori')welt(c,'M.262 .734L.427 .662',base);
     c.restore();
     if(lapel){
       const ve=raised(c,'M.24 .123L.423 .28 .323 .299 .39 .373 .174 .608 .203 .308Z',tone(base,.1),deep,.011);
       weave(c,k,ve);
       thread(c,'M.248 .15L.398 .274 .303 .292 .367 .374 .185 .58',tone(base,.39),.004);
       seam(c,'M.192 .512L.219 .307 .238 .16',light,.008);
       if(k==='leather')dot(c,.337,.379,.016,white);
       if(k==='blazer'&&side===1)dot(c,.242,.798,.023);
     }
     else seam(c,'M.255 .127Q.195 .358 '+edge+' '+(tail-.04),k==='haori'?deep:light,k==='haori'?.075:.028);
     if(!lapel){
       const face='M.278 .13Q.22 .363 '+(edge+.026)+' '+(tail-.046);
       thread(c,face,k==='jean'?gold:tone(base,.41),.004);
       if(k==='bomber'||k==='parka')thread(c,'M.255 .14Q.195 .358 '+edge+' '+(tail-.04),'#493d3a',.011);
       if(side===1&&['jean','varsity','linen'].includes(k))for(const y of [.61,.779])dot(c,edge+.043,y,.015,k==='jean'?gold:white);
     }
     if(k==='trench')for(const y of [.625,.805,.979])dot(c,.249,y,.023);
     if(k==='linen')chestPocket(c,.231,.423,light);
   }
   c.restore();
 });
}

// Anchor the short sleeve to the start of StickKit's quadratic arm. Draw
// after the stick, before its wrist and fingers, including during a reach.
function sleeves(c,D,hands,k,color,st,spec,shoulder,ben){
 const base=k==='varsity'?'#e8d2a4':color,deep=tone(base,-.43);
 for(const side of [-1,1]){
   if(ben&&side!==ben)continue;
   const key=side<0?'armL':'armR';
   const bend=(st?.pose?.[key]||spec.pose?.[key])?.[2]??-.12*side;
   const by=(st?.pose?.[key]||spec.pose?.[key])?.[3]||0;
   const x=vaiX(side,shoulder.w,st?.anim?.xoay),y=shoulder.y+.36*D;
   const dx=(hands[side][0]-x)/D,dy=(hands[side][1]-y)/D;
   const u=Math.min(.32,.155/Math.max(.1,Math.hypot(dx+2*bend,dy+2*by)));
   const tx=dx+2*bend*(1-u),ty=dy+2*by*(1-u),extent=Math.hypot(tx,ty);
   c.save();c.translate(x,y);
   if(spec.khop14){
     // Tay áo cộc ngả đúng theo đoạn tay nó bọc, luôn dài như nhau.
     const q=xuongTay(spec,[0,0],[dx,dy],bend,by).tai(.155).p;
     c.rotate(Math.atan2(-q[0],q[1]));c.scale(D,D*Math.max(.8,Math.min(1.1,Math.hypot(...q)/.155)));
   }else{c.rotate(Math.atan2(-tx,ty));c.scale(D,D*Math.max(.58,Math.min(1.1,extent*u/.155)))}
   const arm=raised(c,'M-.081 .147L-.096 -.019C-.102 -.157 .1 -.157 .096 -.019L.081 .147Q0 .176 -.081 .147Z',base,deep,.011);
   weave(c,k,arm);
   seam(c,'M-.078 .134Q0 .158 .078 .134',tone(base,.28),.014);
   thread(c,'M-.078 .115Q0 .139 .078 .115',deep,.0035);
   c.restore();
 }
}

// Các điểm trên viền ống quần lửng, cùng đường với mẫu phẳng trong bottoms().
function vienOng(start,width,length){
 const v=[[-.035,.09]],bez=(a,b,c,d,t)=>(1-t)**3*a+3*(1-t)**2*t*b+3*(1-t)*t*t*c+t**3*d;
 for(let i=0;i<=20;i++){const t=i/20;v.push([bez(start,start,width,width,t),bez(.09,.09+(length-.09)*.39,length*.68,length,t)])}
 for(let i=1;i<=6;i++)v.push([width+(.045-width)*i/6,length]);
 for(let i=1;i<=20;i++)v.push([.045-.08*i/20,length+(.138-length)*i/20]);
 return v;
}
function bottoms(c,k,color,back,st,spec,w,h,D,covered){
 const length=({short:.285,pleat:.452,denim:.575,khaki:.51,suit:.658,cargo:.601,sport:.346,linen:.693,jogger:.73,cuff:.652,skirt:.505,sailor:.532})[k];
 const skirt=k==='pleat'||k==='skirt',width=k==='linen'?.414:k==='jogger'?(spec.khop14?.325:.304):.357;
 const deep=tone(color,-.36),light=tone(color,.35),sport=k==='jogger'||k==='sport';
 const pose={...spec.pose,...st?.pose},anim=st?.anim||{};
 // Cancel upper-body bend about StickKit's hip. Mirror the actual quadratic
 // stick-leg curve at the hem rather than rotating both legs as one block.
 const bend=(pose.bend||0)+(anim.bend||0);
 const fit=waistFit(w/D,h/D,window.StickKit.BUILD[spec.build||'normal'].belly,bend);
 const waist=fit.scale;
 c.save();c.translate(0,h-.12*D);c.rotate(-bend);c.scale(D,D);
 hipPanel(c,fit,color);
 if(newBottoms[k]){
   drawBottom(c,k,fit,color,back,pose,anim,st?.foot||spec.foot||2.68,h/D+.3,w/D,weave,covered,!!spec.khop14);
   c.restore();return;
 }
 c.save();c.scale(waist,1);c.translate(0,-.052);
 if(skirt){
   // Hạ người sát đất thì váy dồn lại, không chìm xuống sàn.
   if(spec.khop14){const s=Math.min(1,Math.max(.25,((st?.foot||spec.foot||2.68)-(h/D+.3)+.072)/.505));c.transform(1,0,0,s,0,.07*(1-s))}
   const left=-(fit.sides[-1]/waist+.025),right=fit.sides[1]/waist+.025;
   const p=new Path2D();
   p.moveTo(left,.09);p.lineTo(right,.09);
   p.bezierCurveTo(right,.2,.43,.31,.442,.505);p.quadraticCurveTo(0,.575,-.442,.505);
   p.bezierCurveTo(-.43,.31,left,.2,left,.09);p.closePath();
   c.fillStyle=cloth(c,color);c.fill(p);c.lineWidth=.014;c.strokeStyle=ink;c.stroke(p);
   shade(c,k,color,p);
   if(k==='pleat')pair(c,()=>{
     for(let i=0;i<3;i++){
       c.save();c.translate(i*.106,0);
       draw(c,'M.015 .093L.081 .524 .014 .532Z',deep,null);
       seam(c,'M.014 .074V.524',light,.005);c.restore();
     }
   });
   else seam(c,'M-.435 .466Q0 .525 .435 .466',white,.025);
   thread(c,'M-.423 .493Q0 .56 .423 .493',light,.004);
 }else pair(c,side=>{
   const left=side<0;
   if(anim.anChan?.includes(left?'L':'R'))return;
   const rise=(st?.foot||spec.foot||2.68)-(h/D+.3)+.076;
   const lift=(left?anim.liftL:anim.liftR)||0;
   const reach=Math.max(.21,rise-lift);
   const t=Math.min(1,(length-.092)/Math.max(rise,.21));
   const step=(left?anim.footL:anim.footR)??(side*(anim.stepX||0));
   const lb=(left?pose.legL:pose.legR)??.03;
   const dx=side*(2*(1-t)*t*(-2.5*lb)+t*t*(step+side*.02))/waist;
   const dy=.092+t*reach;
   const slant=Math.max(-.72,Math.min(.72,dx/(length-.093)));
   const start=fit.sides[side]/waist,cao=Math.max(.42,(dy-.092)/(length-.092));
   const hip=hongX(w/D,anim.xoay),x14=spec.khop14&&xuongChan(side,hip,(left?pose.legL:pose.legR)??-side*.03,step,lift,(st?.foot||spec.foot||2.68)-(h/D+.3)+.12,(left?anim.goiL:anim.goiR)||0,left?anim.gapL:anim.gapR);
   const w14=x14?muc(x14):0,ve=()=>{
   const p=new Path2D();
   p.moveTo(-.035,.09);p.lineTo(start,.09);
   p.bezierCurveTo(start,.09+(length-.09)*.39,width,length*.68,width,length);
   p.lineTo(.045,length);p.lineTo(-.035,.138);p.closePath();
   c.fillStyle=cloth(c,color);c.fill(p);c.lineWidth=.014;c.strokeStyle=ink;c.stroke(p);c.clip(p);
   c.scale(start/.319,1);
   shade(c,k,color);
   thread(c,'M.298 .076L'+(width-.018)+' '+length,light,.004);
   if(k==='sailor'&&!back)for(const y of [.138,.228,.318])dot(c,.207,y,.021);
   if(k==='cargo'&&!back)chestPocket(c,.141,.23,deep);
   if(k==='sport')seam(c,'M.289 .03L.309 .338',white,.035);
   if(k==='jogger'||k==='cuff')seam(c,'M0 '+(length-.037)+'H.4',k==='cuff'?light:deep,.084);
   if(k==='suit'||k==='linen')seam(c,'M.159 .151L.211 '+length,deep,.009);
   if(back&&!sport)chestPocket(c,.098,.094,deep);
   if(!back&&k!=='sailor')welt(c,'M.135 .049Q.215 .15 .322 .163',color);
   thread(c,'M.04 '+(length-.023)+'H.435','#fff4ccbd',.004);
   };
   if(!w14){c.translate(0,.092);c.transform(1,0,slant,cao,0,0);c.translate(0,-.092);ve();return}
   // Ra khỏi hệ cạp quần rồi uốn mẫu theo xương chân. Chiều dài ống giữ nguyên tỉ lệ trên chân.
   c.scale(side,1);c.translate(0,.052);c.scale(1/waist,1);
   uon(c,x14,w14,[side*waist,0,side*waist*slant,cao,-side*waist*slant*.092,.092-.092*cao-.052],
     {tam:hip/waist,giua:hip/waist+((.045+width)/2-hip/waist)*Math.min(1,anim.xoay||0),co:side*waist*dayChan(anim.xoay),y0:.092,y1:length,ti:Math.min(1.25,x14.L/((spec.foot||2.68)-(h/D+.3)+.076)),
      vien:vienOng(start,width,length),mau:color,muc:ink,san:(st?.foot||spec.foot||2.68)-(h/D+.3)+.11},ve);
 },thuTu(anim.xoay));
 // The yoke bridges the leg panels even at the longest stride.
 if(!skirt){
   draw(c,'M-.319 .091H.319Q.166 .113 0 .17Q-.166 .113 -.319 .091Z',cloth(c,color),null);
 }
 c.restore();
 waistband(c,fit,k,color,back);
 c.restore();
}
const selected=k=>k&&k!=='original';
export function dressDetailed(spec,base,e,st){
 const dress=dresses[e.dress];
 const inside=dress?e.dress:selected(e.shirt)?e.shirt:selected(e.person)?
   (e.person==='artist'?'scarf':e.person==='clerk'?'coat':'collar'):null;
 const special=dress||officeShirts[inside];
 const mid=!dress&&selected(e.middle),outer=!dress&&selected(e.outer),pants=!dress&&selected(e.pants);
 const color=dress?.color||e.color||fabric('shirt',inside)||spec.body.color;
 const shell=e.outerColor||fabric('outer',e.outer);
 let shoulder;
 spec.quanDai=!!(pants&&newBottoms[e.pants]); // máy kiểm do-phim14 chỉ xét chân lòi ở vai mặc quần dài
 if(inside)spec.body={...spec.body,color,dark:tone(color,-.45),tex:undefined,rim:'rgba(255,241,208,.17)'};
 for(const back of [false,true]){
   const slot=back?'clothesBack':'clothes',over=slot+'Over';
   spec[slot]=(c,D,x,y,w,h,K)=>{
     if(!inside)base[slot]?.(c,D,x,y,w,h,K);
     c.save();c.translate(0,y);c.scale(w,h);
     if(special)officeBody(c,inside,color,back);
     else if(inside)inner(c,shirtCuts[inside]?(inside.startsWith('polo')?'polo':'collar'):inside,color,back);
     if(mid)middle(c,e.middle,e.middleColor||fabric('middle',e.middle),back);
     c.restore();
   };
   spec[over]=(c,D,x,y,w,h,K)=>{
     if(!inside)base[over]?.(c,D,x,y,w,h,K);
     c.save();c.translate(0,y);
     if(pants)bottoms(c,e.pants,e.pantsColor||fabric('pants',e.pants),back,st,spec,w,h,D,inside==='knotShoulder');
     if(special)officeHem(c,inside,color,back,st,spec,w,h,D);
     shoulder={y,w,back};
     if(!back&&selected(e.necklace)){
       const pose={...spec.pose,...st?.pose};
       c.save();c.scale(D,D);
       drawNeck(c,e.necklace,w/D,h/D,(pose.lean||0)+(pose.bend||0)+(st?.anim?.bend||0));
       c.restore();
     }
     if(outer){c.scale(w,h);if(jackets[e.outer])jacketBody(c,e.outer,shell,back);else cover(c,e.outer,shell,back,mid)}
     c.restore();
   };
 }
 if(shirtCuts[inside]||special||outer||selected(e.watch)||selected(e.bracelet)){
   spec.khoVai14=(D,x,y,w)=>{shoulder={y,w,back:false}};
   spec.propBehind=(c,D,hands,K,ben)=>{
     if(outer&&shoulder&&jackets[e.outer])officeSleeves(c,D,hands,e.outer,shell,st,spec,shoulder,ben);
     else if(outer&&shoulder)sleeves(c,D,hands,e.outer,shell,st,spec,shoulder,ben);
     else if((special||shirtCuts[inside])&&shoulder)officeSleeves(c,D,hands,inside,color,st,spec,shoulder,ben);
     if(ben!==1)base.propBehind?.(c,D,hands,K);
     if(!shoulder)return;
     c.save();c.scale(D,D);
     for(const side of [-1,1]){
       const k=side<0?e.watch:e.bracelet;
       if(!selected(k)||ben&&side!==ben)continue;
       const arm=side<0?'armL':'armR';
       const bend=(st?.pose?.[arm]||spec.pose?.[arm])?.[2]??-.12*side;
       const by=(st?.pose?.[arm]||spec.pose?.[arm])?.[3]||0;
       const anchor=[vaiX(side,shoulder.w/D,st?.anim?.xoay),shoulder.y/D+.36];
       const frame=wristFrame(anchor,hands[side].map(v=>v/D),bend,side,shoulder.back,by,spec);
       drawWrist(c,frame,k);
     }
     c.restore();
   };
 }
}
