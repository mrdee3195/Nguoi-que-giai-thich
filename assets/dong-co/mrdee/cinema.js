import {THREE as T} from '../dong-co.js';
// All transforms are evaluated from absolute time. One shadow caster in both preview and export.
const pi=Math.PI,tau=2*pi;
function random(seed){return ()=>((seed=seed*16807%2147483647)-1)/2147483646}
function paint(w,h,draw){
 const canvas=document.createElement('canvas');canvas.width=w;canvas.height=h;
 draw(canvas.getContext('2d'),w,h,random(623));
 const map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace;map.anisotropy=8;return map;
}
function place(g,o,x,y,z){o.position.set(x,y,z);g.add(o);return o}
function surface(g,map,x,y,z,w,h,opacity=1,flat=false){
 const m=new T.MeshBasicMaterial({map,transparent:true,depthWrite:false,opacity,side:T.DoubleSide,fog:false});
 const o=place(g,new T.Mesh(new T.PlaneGeometry(w,h),m),x,y,z);
 if(flat)o.rotation.x=-pi/2;return o;
}
function batch(g,geo,rows,m=new T.MeshStandardMaterial({roughness:.49,metalness:.23})){
 const obj=new T.InstancedMesh(geo,m,rows.length),d=new T.Object3D();
 rows.forEach(([color,x,y,z,a,b,c,rx=0,ry=0,rz=0],i)=>{
   d.position.set(x,y,z);d.scale.set(a,b,c);d.rotation.set(rx,ry,rz);d.updateMatrix();
   obj.setMatrixAt(i,d.matrix);obj.setColorAt(i,new T.Color(color));
 });
 obj.receiveShadow=true;g.add(obj);return obj;
}
const boxes=(g,rows)=>batch(g,new T.BoxGeometry(),rows);
function halo(g,map,x,y,z,w,h,color,opacity){
 const sp=surface(g,map,x,y,z,1,1,opacity);
 sp.material.color.set(color);sp.material.blending=T.AdditiveBlending;
 sp.scale.set(w,h,1);sp.userData.skipAO=true;return sp;
}
function clouds(g,dusk){
 const map=paint(1536,512,(c,w,h,r)=>{
   for(let i=0;i<44;i++){
     const x=w*r(),y=h*r(),a=20+r()*112;
     for(let j=0;j<40;j++){
       c.fillStyle=dusk?'rgba(248,223,177,.086)':'rgba(147,184,243,.077)';
       c.beginPath();c.ellipse(x+(r()-.5)*a*2,y+(r()-.5)*a*.15,a*(r()+.2),a*r()*.086,-.056,0,tau);c.fill();
     }
   }
 });
 const layer=surface(g,map,0,7.8,-23.3,32,10,dusk?.28:.24);
 return t=>layer.position.x=Math.sin(t*.09)*.73;
}
function canopy(g,night){
 // Hanging stems and overlapping lanceolate leaves in two depth planes.
 const map=paint(900,780,(c,w,h,r)=>{
   for(let i=0;i<7;i++){
     const x=i*112+10,y=140+r()*410;
     c.beginPath();c.moveTo(x-65,0);c.quadraticCurveTo(x+44,y*.5,x-22,y);
     c.lineWidth=2.5;c.strokeStyle=night?'#18294b':'#69562e';c.stroke();
     for(let j=1;j<=14;j++){
       const u=j/14,v=y*u,b=x-65+218*u-175*u*u,side=j%2?-1:1;
       c.save();c.translate(b,v);c.rotate(side*(.26+r()*.81));
       const len=54+r()*117;
       c.fillStyle=night?['#202f54','#101c37','#293860'][j%3]:['#777934','#a47b30','#ab572b','#67753a'][j%4];
       c.beginPath();c.moveTo(0,0);c.quadraticCurveTo(-22,len*.44,3,len);c.quadraticCurveTo(9,len*.36,0,0);c.fill();c.restore();
     }
   }
 });
 const leaves=[-1,1].map((k,i)=>{
   const o=surface(g,map,k*(night?1.53:1.67),night?3.30:3.65,-1.35-i*.44,1.99,2.04);
   o.material.alphaTest=.35;o.scale.x=k;return o;
 });
 return t=>leaves.forEach((o,i)=>o.rotation.z=(i?-.18:.12)+.032*Math.sin(t*1.64+i)+.015*Math.sin(t*3.16));
}
function steam(g,map,x,y,z,h){
 const parts=Array.from({length:9},()=>halo(g,map,x,y,z,.05,h*.44,0xffeccb,0));
 return t=>parts.forEach((sp,i)=>{
   const u=(t*.49+i/9)%1;
   sp.position.set(x+h*(.086*Math.sin(7*u-t*2+i*.06)+.14*u),y+h*u,z+.016*Math.cos(t*.9+u*3));
   sp.scale.x=h*(.21+.26*u);sp.material.opacity=.074*Math.sin(u*pi);
 });
}
function mountain(g,night,dot,api){
 const update=[canopy(g,night),clouds(g,!night)];
 if(night){
   const moon=g.children.find(o=>o.geometry?.type==='CircleGeometry'&&o.position.z===-26);
   if(moon){
     moon.material=moon.material.clone();
     moon.material.map=paint(512,512,(c,w,h,r)=>{
       c.fillStyle='#fffef6';c.fillRect(0,0,w,h);
       for(let i=0;i<620;i++){
         const x=r()*w,y=r()*h;
         c.fillStyle='rgba(136,155,184,'+(.02+r()*.092)+')';c.beginPath();
         c.arc(x,y,2+32*r()**4,0,tau);c.fill();
       }
     });
   }
   const stars=paint(1408,1536,(c,w,h,r)=>{
     for(let j=0;j<770;j++){
       const x=r()*w,y=r()*h,b=r()**7;
       c.fillStyle='rgba(223,239,255,'+(.2+.8*r())+')';c.beginPath();c.arc(x,y,.55+b*1.7,0,tau);c.fill();
       if(b>.78){c.fillRect(x-5,y-.4,10,.8);c.fillRect(x-.4,y-7,.8,14)}
     }
   });
   surface(g,stars,3.88,11.37,-27,18,17,.88);
   const glow=halo(g,dot,-.378,.682,.64,.96,1.14,0xff883a,.33);
   update.push(t=>glow.material.opacity=.35+.027*Math.sin(5.9*t)+.012*Math.sin(11*t));
   update.push(steam(g,dot,.248,.494,.489,.21));
   const rows=[];
   for(const x of [-.68,.68])rows.push(['#e6a355',x,.342,.746,1.3,.005,.008]);
   for(let j=0;j<5;j++)rows.push(['#c89349',.019,.427+.0039*j,.6815,.221,.00056,.0009]);
   boxes(g,rows);
   for(const [x,z,w] of [[-.378,.49,.44],[.248,.489,.21],[.018,.55,.37]])api.contact(g,x,z,w,w*.74,.63,.421);
 }else{
   halo(g,dot,3.21,5.74,-25,10,10,0xffbc62,.41);
   const bars=[];
   for(let i=-9;i<=9;i++){
     const x=i*.145;
     bars.push(['#6a3321',x,2.986,-.77,.024,.15,.064],['#a16831',x,2.972,-.742,.083,.014,.027,0,0,pi/4],
       ['#a16831',x,2.972,-.742,.083,.014,.027,0,0,-pi/4]);
   }
   bars.push(['#592614',0,2.903,-.77,3,.025,.074],['#d6a858',0,2.92,-.73,3,.008,.014]);
   boxes(g,bars);api.contact(g,0,.389,.66,.36,.7,.601);
 }
 return update;
}
function carpet(){
 return paint(1024,1024,(c,w,h,r)=>{
   const grad=c.createLinearGradient(0,0,w,0);
   for(const [p,col] of [[0,'#43192a'],[.11,'#9e3438'],[.5,'#86273b'],[.91,'#a53841'],[1,'#4a1c31']])grad.addColorStop(p,col);
   c.fillStyle=grad;c.fillRect(0,0,w,h);
   const diamond=(x,y,a,color,b)=>{
     c.save();c.translate(x,y);c.rotate(pi/4);c.strokeStyle=color;c.lineWidth=b;c.strokeRect(-a,-a,2*a,2*a);c.restore();
   };
   for(let x=0;x<=w;x+=64)for(let y=0;y<=h;y+=64)diamond(x,y,22,'#ff92602b',2);
   for(const x of [76,948]){
     for(let j of [-1,1])for(const a of [42,50,56]){
       c.fillStyle='#e4af63';c.fillRect(x+j*a,0,a===50?6:2,h);
     }
     for(let y=32;y<h;y+=64){
       diamond(x,y,21,'#eda54e',4);diamond(x,y,11,'#ffc071',2);
     }
   }
   c.save();c.translate(512,512);
   for(let i=0;i<16;i++){
     c.rotate(pi/8);c.strokeStyle='#ec995386';c.lineWidth=3;c.beginPath();
     c.moveTo(0,68);c.bezierCurveTo(112,302,0,230,0,330);c.bezierCurveTo(0,230,-112,302,0,68);c.stroke();
     diamond(0,181,16,'#ffbb6888',4);diamond(0,350,7,'#ffcc79aa',3);
   }
   c.restore();
   for(let i=0;i<78000;i++){c.fillStyle=r()<.5?'#ffe3a31c':'#2e061a2b';c.fillRect(w*r(),h*r(),1+4*r(),1)}
 });
}
function palace(g,dot,map){
 const tile=g.children.find(o=>o.isGroup&&o.position.z===-11.8);
 if(!tile)return [];
 const red=new T.MeshStandardMaterial({map,roughness:.94,bumpMap:map,bumpScale:.008});
 for(const o of g.children)if(o.isMesh&&Math.abs(o.scale.x-3.83)<.001)o.material=red;
 const rows=[],rods=[];
 for(const floor of tile.children.filter(o=>o.isGroup)){
   const k=tile.scale.x*floor.scale.x,dx=tile.position.x,dy=tile.scale.x*floor.position.y,dz=tile.position.z;
   function box(c,x,y,z,w,h,d,angle=0){rows.push([c,dx+x*k,dy+y*k,dz+z*k,w*k,h*k,d*k,0,0,angle])}
   for(let i=-3;i<=3;i++){
     const x=i*.45;
     for(let j=-2;j<=2;j++)box('#713223',x,.95+j*.132,1.314,.354,.018,.02);
     for(let j of [-1,1])box('#5f2423',x+j*.105,.95,1.316,.016,.86,.022);
     for(let j of [-1,1])box('#e6a65a',x,.95,1.33,.21,.014,.022,j*pi/4);
   }
   for(let y of [.39,.46,1.42,1.47,1.585])box('#eac476',0,y,1.486,3.46,.026,.06);
   for(let i=-13;i<=13;i++)box('#48242b',i*.12,1.53,1.494,.023,.14,.06);
   for(let j of [-1,1])for(const y of [.15,.31,1.41,1.5])box('#e4aa53',j*1.58,y,1.481,.27,.05,.27);
   for(let i=-31;i<=31;i++){
     const x=i*.09,y=.26*(x/2.8)**4;
     rods.push([i%2?'#2b4556':'#35586a',dx+x*k,dy+(1.978+y)*k,dz+1.945*k,.043*k,1.18*k,.043*k,-1.05]);
     box('#de9350',x,1.673+y,2.435,.09,.054,.091);
     box('#522333',x,1.61+y,2.41,.091,.078,.071);
   }
   for(const j of [-1,1]){
     const x=dx+k*j*1.29,z=dz+1.82*k,y=dy+k*1.204;
     rods.push(['#f4491d',x,y,z,.105*k,.29*k,.105*k],['#ffb442',x,y-.18*k,z,.012*k,.164*k,.012*k]);
     halo(g,dot,x,y,z+.12*k,1.4*k,1.23*k,0xff7026,.44);
   }
 }
 boxes(g,rows);batch(g,new T.CylinderGeometry(1,1,1,8),rods);
 const r=random(44),dust=[];
 for(let i=0;i<64;i++)dust.push(['#ffd483',r()*6-3,.12+r()*3.8,-r()*7-1,.009,.014,.007,r()*3,0,r()*2]);
 const sparks=batch(g,new T.OctahedronGeometry(),dust,new T.MeshBasicMaterial({transparent:true,opacity:.78,depthWrite:false}));
 const riders=g.children.filter(o=>o.isGroup&&o.getObjectByName('Neck1'));
 const trail=riders.map(o=>[o,halo(g,dot,0,0,0,1.52,.46,0xef9956,.35)]);
 return [t=>{
   sparks.position.set(.31*Math.sin(t*1.3),.245*Math.cos(t*.75),.12*Math.sin(t*2));
   for(const [o,sp] of trail)sp.position.set(o.position.x,.17+.021*Math.cos(t*8),o.position.z-.77);
 }];
}
function glass(pivot){
 // Reflect a soft studio strip in the cover glass, leaving the text readable.
 const map=paint(256,512,(c,w,h)=>{
   const g=c.createLinearGradient(0,0,w,h*.32);
   for(const [u,a] of [[0,.04],[.28,.16],[.29,.44],[.54,.18],[.55,.02],[.68,.15],[.7,.02],[1,0]])g.addColorStop(u,'rgba(206,232,255,'+a+')');
   c.fillStyle=g;c.beginPath();c.roundRect(0,0,w,h,16);c.fill();
 });
 surface(pivot,map,0,.0366,0,.199,.394,.52,true);
 const rows=[['#30363f',0,.0162,.2047,.039,.009,.002]];
 for(const x of [-1,1])for(let i=1;i<=5;i++)rows.push(['#1f222d',x*(.032+.008*i),.016,.2048,.005,.005,.002]);
 boxes(pivot,rows);
}
export function cinema(api){
 const dot=paint(128,128,c=>{
   const a=c.createRadialGradient(64,64,0,64,64,64);
   for(const [r,v] of [[0,1],[.17,.73],[.43,.29],[.78,.044],[1,0]])a.addColorStop(r,'rgba(255,255,255,'+v+')');
   c.fillStyle=a;c.fillRect(0,0,128,128);
 });
 const jobs=new Map(),p=api.plan,rooms=new Set(p.shots.map(s=>s.room));
 const practical=new T.PointLight(0xffc081,0,4,2);api.scene.add(practical);
 const detail=p.v11.sets13;
 const rug=detail&&['giap','ngoc','bang'].some(k=>rooms.has(k))?carpet():null;

 for(const name of rooms){
   const g=api.scene.getObjectByName(name);
   if(!g||!detail)continue;
   if(['moon','ridge'].includes(name))jobs.set(name,mountain(g,name==='moon',dot,api));
   if(rug&&['bang','giap','ngoc'].includes(name))jobs.set(name,palace(g,dot,rug));
   if(name==='dine'){
     const fx=[];
     for(const x of [-.428,.431]){
       api.contact(g,x,.581,.33,.25,.76,.771);api.contact(g,x-.211,.491,.2,.18,.58,.771);
       fx.push(steam(g,dot,x,.874,.58,.25));
     }
     for(const x of [-.175,.175])api.contact(g,x,.936,.43,.42,.7,.765);
     halo(g,dot,.087,1.929,.14,1.64,1,0xffc588,.25);
     jobs.set(name,fx);
   }
 }
 const fog=new T.FogExp2(0xdf8964,.022);
 return (s,t)=>{
   const name=s.room,night=s.time==='night',game=jobs.has(name)&&['bang','giap','ngoc'].includes(name);
   const local=jobs.has(name)&&({moon:[-.34,.732,.659,.34],ridge:[-.88,1.97,-.55,.72],dine:[.087,1.87,.21,1.26]})[name];
   if(game)api.scene.fog=fog;
   else if(api.scene.fog===fog)api.scene.fog=null;
   const src=local||(game?[.84,2.31,-1.92,2.63]:[s.side<0?1.66:-1.66,2.21,1.21,night?.23:.38]);
   practical.position.set(...src.slice(0,3));practical.intensity=src[3]*(s.studio?.glow??1);
   practical.color.set(name==='moon'||name==='dine'||game?0xffb05f:night?0x9dc7ff:0xffe1ae);
   for(const job of jobs.get(name)||[])job(t);
   api.post.look13?.(game?'gold':night?'blue':s.time==='dawn'||s.time==='sunset'?'amber':'natural');
 };
}
