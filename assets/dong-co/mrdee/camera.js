import {cameraAt,actorAt,propAt,smooth,mix} from '../nhip-v9.js';
// Offsets relative to target in metres. FOV in degrees. Positive z faces the audience.
export const cameras={
 crane:'Cẩu máy hạ theo cung',breath:'Tiến rồi dừng theo nhịp',orbit:'Vòng 3/4',glide:'Trượt sau tiền cảnh',
 hold:'Giữ khung',push:'Tiến gần',pull:'Lùi xa',slide:'Trượt ngang',diagonal:'Tiến chéo',
 arc:'Vòng cung',rise:'Nâng máy',descend:'Hạ thấp',past:'Lướt qua tiền cảnh',reveal:'Hé lộ',
 shoulder:'Qua vai',pov:'Góc nhìn nhân vật',low:'Sát mặt đất',top:'Từ trên cao',dutch:'Nghiêng máy',
 eyes:'Đặc tả mắt',reaction:'Cận phản ứng',rack:'Chuyển nét',slow:'Tiến chậm',linger:'Giữ rồi lùi',
 wide:'Đại toàn cảnh',fly:'Bay qua địa hình',track:'Bám nhân vật',over:'Vượt vật cản',approach:'Toàn đến cận'
};
const paths={
 crane:[[-1.4,1.8,4],[.34,.12,2.65]],breath:[[-.19,.02,2.36],[.07,.025,1.74]],orbit:[[0,0,3.22],[0,0,3.22]],glide:[[1.31,.25,2.98],[-.84,.1,2.61]],
 push:[[0,0,3.5],[0,0,2]],pull:[[0,0,2],[0,.3,4.8]],slide:[[-1,.1,3],[1,.1,3]],
 diagonal:[[-1,.22,3.5],[.15,0,2]],arc:[[1,.1,3],[-1,.1,3]],rise:[[0,-.65,3],[0,1,3]],
 descend:[[.2,1.2,3],[.2,-.25,2.8]],past:[[-1,.1,2],[1,.04,2.6]],reveal:[[-.8,.5,3.6],[.1,0,3]],
 shoulder:[[.82,.28,2.1],[.78,.22,1.94]],pov:[[0,.25,1.96],[.07,.27,1.9]],low:[[.6,-1.08,2.9],[.2,-1,2.65]],
 top:[[0,3.8,.5],[.24,3.4,.45]],dutch:[[.1,.1,2.9],[-.3,.1,2.5]],
 eyes:[[.06,.03,.87],[.02,.01,.8]],reaction:[[.11,0,1.68],[.04,0,1.48]],
 rack:[[.15,.1,3],[.15,.1,3]],slow:[[.26,.14,1.94],[.09,.06,1.72]],linger:[[0,0,2],[0,.38,4]],
 wide:[[3,2,10],[2.5,2.2,10.5]],fly:[[-3,3.2,9],[2,1.6,5]],track:[[.35,.2,3],[.35,.2,3]],
 over:[[.1,.1,4],[.2,.15,2.4]],approach:[[.9,1.3,6],[.03,.06,1.8]]
};
const add=(a,b)=>a.map((x,i)=>x+b[i]);
export function anchor(p,s,f,target){
 const a=s.actors[target];
 if(a)return add(actorAt(a,s,f),[0,1.34,0]);
 if(s.show.includes(target))return propAt(p,target,f).pos;
 return null;
}
export function view(p,s,f,e={}){
 const c=e.camera||{},k=c.preset,orig=s.camera;
 const stop=c.speed==null?orig.stop:s.a+(s.b-s.a-1)/c.speed;
 let u=Math.min(1,Math.max(0,(f-s.a)/Math.max(1,stop-s.a)));
 if(k==='breath')u=Math.min(1,u/.68);
 if(k==='linger')u=Math.max(0,(u-.52)/.48);
 if(k==='reaction')u=Math.min(1,u*2.5);
 if(k==='hold')u=0;
 const t=c.linear?u:smooth(u),target=anchor(p,s,k==='hold'?s.a:f,c.target);
 const base=cameraAt(s,k==='hold'?s.a:f);
 let look=target||base.look,eye=base.eye;
 if(paths[k]){
   const [a,b]=paths[k];const v=mix(a,b,t);
   if(k==='crane')v[1]-=.44*Math.sin(t*Math.PI);
   if(k==='orbit'){const theta=(t-.5)*1.58;v[0]=3.22*Math.sin(theta);v[2]=3.22*Math.cos(theta);v[1]=.11*Math.sin(t*Math.PI)}
   if(k==='glide')v[2]-=.28*Math.sin(t*Math.PI);
   if(k==='over')v[1]+=Math.sin(t*Math.PI)*1.6;
   if(k==='arc'){const theta=(t-.5)*1.24;v[0]=Math.sin(theta)*3;v[2]=Math.cos(theta)*3}
   if(k==='low')v[1]=Math.max(-look[1]+.1,v[1]);
   if(k==='pov'||k==='shoulder'){
     const origin=anchor(p,s,f,c.from);
     if(origin&&c.from!==c.target){
       const dx=look[0]-origin[0],dz=look[2]-origin[2],len=Math.hypot(dx,dz)||1;
       const z=k==='pov'?.2:-.56,x=k==='pov'?0:.36;
       eye=add(origin,[(dx*z-dz*x)/len,k==='pov'?0:.08,(dz*z+dx*x)/len]);
     }else eye=add(look,v);
   }else eye=add(look,v);
 }else if(c.speed!=null&&!k){
   eye=mix(orig.eye,orig.endEye||orig.eye,t);
   if(!target)look=mix(orig.look,orig.endLook||orig.look,t);
 }
 if(c.yaw||c.height||c.distance){
   const r=(c.yaw||0)*Math.PI/180,x=eye[0]-look[0],z=eye[2]-look[2],m=c.distance||1;
   eye=[look[0]+m*(x*Math.cos(r)+z*Math.sin(r)),eye[1]+(c.height||0),look[2]+m*(z*Math.cos(r)-x*Math.sin(r))];
 }
 const d=Math.hypot(...eye.map((x,i)=>x-look[i]));
 return {eye,look,fov:c.fov??({eyes:26,reaction:34,wide:49,pov:53}[k]||base.fov),
  roll:(c.roll??(k==='dutch'?9:0))*Math.PI/180,
  focus:k==='rack'?(c.nearFocus??d*.52)*(1-t)+(c.farFocus??d)*t:c.focus||0};
}
export function signature(v){
 const [x,y,z]=v.eye.map((x,i)=>x-v.look[i]),d=Math.hypot(x,y,z);
 return [Math.atan2(x,z),Math.atan2(y,Math.hypot(x,z)),Math.log(Math.max(.01,d*Math.tan(v.fov*Math.PI/360))),v.roll||0];
}
export function similar(a,b){
 return Math.cos(a[0]-b[0])>Math.cos(.16)&&Math.abs(a[1]-b[1])<.14&&Math.abs(a[2]-b[2])<.21&&Math.abs(a[3]-b[3])<.1;
}
export function checkCamera(p){
 const history=[],notes=[];
 for(const s of p.shots){
   const states=[s.a,(s.a+s.b-1)/2,s.b-1].map(f=>view(p,s,f,s.studio));
   if(states.some(v=>v.eye[1]<0||Math.hypot(...v.eye.map((x,i)=>x-v.look[i]))<.09))notes.push(s.id+' · kiểm máy sát đất hoặc trùng đích');
   const keys=states.map(signature);
   if(history.length===2&&history.every(old=>old.every((v,i)=>similar(v,keys[i]))))notes.push(s.id+' · ba bố cục gần giống dù tên góc khác nhau');
   if(history.length===2)history.shift();
   history.push(keys);
 }
 return notes;
}
