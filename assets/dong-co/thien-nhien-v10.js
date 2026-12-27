import {THREE as T} from './dong-co.js';
import {wind10} from './nhip-v10.js';
const pi=Math.PI;
export function random10(seed){
 return ()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
}
const flat=(c,m=0)=>new T.MeshStandardMaterial({color:c,roughness:.72,metalness:m});
function put(g,geo,mat,x,y,z){
 const q=new T.Mesh(geo,mat);g.add(q);q.position.set(x,y,z);q.receiveShadow=true;return q;
}
export function hills10(room,{seed=105,shade='#325553',mist='#fff4dc',depth=5}={}){
 const rnd=random10(seed),waves=[];
 // Individual ridges recede through the warm atmospheric haze.
 for(let j=0;j<depth;j++){
   const geo=new T.PlaneGeometry(80,8,256,28),p=geo.attributes.position;
   const colors=[],low=new T.Color(shade),high=new T.Color('#a4b398');
   const k=rnd()*62,off=6+j*6;
   for(let i=0;i<p.count;i++){
     let x=p.getX(i),u=(p.getY(i)+4)/8,r=x+k;
     const peaks=1.5*Math.sin(r*.52)+.7*Math.cos(r*1.17)+.41*Math.sin(r*2.5)+.13*Math.cos(r*5.7);
     const h=1+j*.62+peaks+Math.abs(x)*.11;
     const y=-6+u*(h+6)+.14*rnd(),z=3*(1-u)+.38*Math.sin(1.6*r)+.24*rnd();
     p.setXYZ(i,x,y,z);
     colors.push(...low.clone().lerp(high,Math.max(0,u-.68)*1.2+rnd()*.1).toArray());
   }
   geo.setAttribute('color',new T.Float32BufferAttribute(colors,3));geo.computeVertexNormals();
   put(room,geo,new T.MeshStandardMaterial({vertexColors:true,roughness:1,side:T.DoubleSide}),0,0,-off);
 }
 const canvas=document.createElement('canvas');canvas.width=512;canvas.height=128;
 const c=canvas.getContext('2d');
 for(let i=0;i<190;i++){
   const x=40+rnd()*432,y=64+(rnd()-.5)*42,r=14+rnd()*29;
   const g=c.createRadialGradient(x,y,0,x,y,r);g.addColorStop(0,'#ffffff56');g.addColorStop(1,'#ffffff00');
   c.fillStyle=g;c.fillRect(x-r,y-r,r*2,r*2)
 }
 const tex=new T.CanvasTexture(canvas);
 for(let i=0;i<15;i++){
   const z=-4-i*1.28,x=6*(rnd()-.5),y=-.3+rnd()*2.3;
   const cloud=put(room,new T.PlaneGeometry(16+rnd()*14,1+rnd()*2),
    new T.MeshBasicMaterial({map:tex,transparent:true,opacity:.15+rnd()*.19,depthWrite:false,color:mist,fog:false}),x,y,z);
   waves.push(t=>{cloud.position.x=x+1.4*Math.sin(t*.11+i);cloud.position.y=y+.08*Math.cos(i+t*.21)})
 }
 return t=>waves.forEach(fn=>fn(t));
}
export function bamboo10(room,{x=1,z=-1,h=4,count=6,seed=26}={}){
 const rnd=random10(seed),grove=new T.Group();grove.position.set(x,0,z);room.add(grove);
 const mats=['#587443','#829248','#31584b','#76a267'].map(v=>flat(v));
 const leaf=new T.Shape();leaf.moveTo(0,0);leaf.quadraticCurveTo(.09,.046,.23,-.07);leaf.quadraticCurveTo(.1,-.036,0,0);
 const geom=new T.ShapeGeometry(leaf);
 for(let i=0;i<count;i++){
   const cane=new T.Group();grove.add(cane);
   cane.position.set((rnd()-.5)*.72,0,-rnd());cane.rotation.z=(rnd()-.5)*.47;
   for(let j=0;j<10;j++){
     let y=h*j/10;
     put(cane,new T.CylinderGeometry(.023,.027,h*.1,10),mats[i%4],0,y+h*.05,0);
     put(cane,new T.CylinderGeometry(.029,.029,.013,10),mats[2],0,y,0);
     if(j<2||rnd()<.41)continue;
     const twig=new T.Group();cane.add(twig);twig.position.y=y;
     twig.rotation.z=(rnd()-.5)*1.15;twig.rotation.y=rnd()>.5?pi:0;
     const branch=put(twig,new T.CylinderGeometry(.002,.009,.48,6),mats[2],.23,.07,0);branch.rotation.z=-1.28;
     for(let l=0;l<11;l++){
       const mat=mats[Math.floor(rnd()*4)];mat.side=T.DoubleSide;
       const blade=put(twig,geom,mat,.11+l*.034,.03+l*.011,0);
       blade.rotation.set(rnd()-.5,rnd()*2-1,rnd()*2.3-1.2);
       blade.scale.setScalar(.48+rnd()*.7)
     }
   }
 }
 return t=>{grove.rotation.z=.041*wind10(t+seed*.09).leaves;grove.rotation.x=.017*Math.cos(seed+t*1.72)}
}
export function petals10(room,{seed=14,color='#ffb47d',count=36}={}){
 const rnd=random10(seed),leaves=[];
 const g=new T.SphereGeometry(1,7,4),m=flat(color);
 for(let i=0;i<count;i++){
   const b=put(room,g,m,0,0,-rnd()*3-.38);b.scale.set(.031,.006,.011);
   leaves.push([b,rnd()*7-4,rnd()*4,rnd()*.34+.27])
 }
 return t=>{for(const [b,x,y,s] of leaves){
   const a=t*s+y;
   b.position.x=x+.52*(a%4)+.19*Math.sin(a*5);
   b.position.y=3.8-a%4;b.rotation.x=a*7;b.rotation.z=a*4
 }}
}
// Both suspended pans stay level while the beam rotates around the central pin.
export function scale10(room,pos=[0,1.06,.35],size=1){
 const base=new T.Group();room.add(base);base.position.fromArray(pos);base.scale.setScalar(size);
 const bronze=flat('#c88638',.62),brass=flat('#fac467',.68),wood=flat('#723221'),silk=flat('#8b3127');
 function tube(g,a,b,r,m){
  const v=new T.Vector3(...a),end=new T.Vector3(...b),n=end.clone().sub(v);
  const bar=put(g,new T.CylinderGeometry(r,r,n.length(),14),m,...v.lerp(end,.5).toArray());
  bar.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),n.normalize());return bar
 }
 for(const [r,y,h,m] of [[.17,-.484,.045,wood],[.151,-.456,.013,brass],[.104,-.431,.04,bronze],[.036,-.406,.035,brass]]){
   put(base,new T.CylinderGeometry(r*.92,r,h,48),m,0,y,-.052)
 }
 tube(base,[0,-.42,-.052],[0,.086,-.052],.019,bronze);
 const beam=new T.Group();base.add(beam);
 put(beam,new T.BoxGeometry(.92,.029,.036),wood,0,0,0);
 tube(beam,[-.45,.015,.016],[.45,.015,.016],.003,brass);
 for(let i=-9;i<=9;i++)put(beam,new T.BoxGeometry(.003,.011,.004),brass,i*.043,.005,.019);
 put(beam,new T.SphereGeometry(.043,26,16),brass,0,0,0);
 const pans=[];
 for(const s of [-1,1]){
   const hook=new T.Group();beam.add(hook);hook.position.x=s*.428;pans.push(hook);
   put(hook,new T.TorusGeometry(.028,.006,8,22),brass,0,-.026,0);
   for(let k=0;k<3;k++)tube(hook,[0,-.051,0],[.153*Math.cos(2*pi*k/3),-.306,.153*Math.sin(2*pi*k/3)],.0035,silk);
   const profile=[[.001,-.35],[.081,-.346],[.13,-.332],[.156,-.304],[.153,-.301],[.124,-.326],[.082,-.34],[.001,-.344]];
   put(hook,new T.LatheGeometry(profile.map(a=>new T.Vector2(...a)),48),bronze,0,0,0);
   const rim=put(hook,new T.TorusGeometry(.154,.005,8,48),brass,0,-.304,0);rim.rotation.x=pi/2;
 }
 base.traverse(q=>{if(q.isMesh)q.castShadow=true});
 return (t,pulse=0)=>{
   const kick=Math.max(0,t-pulse);
   const a=.064*Math.cos(t*3.14)+.155*Math.sin(kick*4.65)*Math.exp(-kick*.48);
   beam.rotation.z=a;
   pans.forEach((p,i)=>p.rotation.z=-a+(i?1:-1)*.025*Math.sin(kick*6)*Math.exp(-kick*.71));
 };
}
