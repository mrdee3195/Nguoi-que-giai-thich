// Keep the verified V9 lighting and coordinate model. V10 adds timed performance and atmosphere.
import {createV9} from './v9.js';
import {lipsyncAt,THREE as T} from './dong-co.js';
import {shotAt,shutterV9} from './nhip-v9.js';
import {play10,wind10} from './nhip-v10.js';
export {wind10};
// SSAOPass excludes transparent objects. Write normals only on the opaque
// character pixels, after the room, preserving nearer props and the background.
// Tập có thể thêm tấm hình ngoài danh sách vai, như MrDee 2D, em bé trong nôi, chiếc áo. Tấm cắt giấy đặc nào cũng tự được che,
// nếu không bóng khe của đồ vật phía sau in lên mặt, trông như người trong suốt. Khói, hào quang không có alphaTest nên không tính.
// Tấm tự sáng (MeshBasicMaterial) thì không nhận bóng khe từ phía nào, giống như không nhận ánh sáng.
function cutout(o){
 const m=o.material,g=o.geometry?.attributes;
 return o.isMesh&&!o.isInstancedMesh&&!o.isSkinnedMesh&&m.alphaTest>0&&m.map&&!m.alphaMap&&m.depthWrite&&m.colorWrite&&
   !o.userData.skipAO&&g.uv&&g.normal;
}
export function actorNormals(api){
 const mask=new T.Scene(),pairs=new Map();
 const cover=mesh=>{
   const material=new T.ShaderMaterial({
     side:T.DoubleSide,uniforms:{picture:{value:null},place:{value:new T.Matrix3()},lit:{value:1}},
     vertexShader:'uniform mat3 place;varying vec2 st;varying vec3 n;void main(){st=(place*vec3(uv,1.)).xy;n=normalMatrix*normal;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
     fragmentShader:'uniform sampler2D picture;uniform float lit;varying vec2 st;varying vec3 n;void main(){if(texture2D(picture,st).a<0.5)discard;gl_FragColor=vec4(normalize(gl_FrontFacing?n:-n)*.5+.5,lit);}'
   });
   const proxy=new T.Mesh(mesh.geometry,material);
   proxy.matrixAutoUpdate=false;mask.add(proxy);pairs.set(mesh,proxy);
 };
 for(const {mesh} of api.actors.values())cover(mesh);
 const previous=api.scene.onAfterRender;
 api.scene.onAfterRender=function(renderer,scene,camera,...rest){
   previous?.call(this,renderer,scene,camera,...rest);
   if(!scene.overrideMaterial?.isMeshNormalMaterial||renderer.autoClear)return;
   renderer.render(mask,camera);
 };
 return ()=>{
  api.scene.traverse(o=>{if(!pairs.has(o)&&cutout(o))cover(o)});
  for(const [mesh,proxy] of pairs){
   // Ẩn cả nhóm chứa nó thì tấm che cũng phải ẩn.
   let o=mesh;while(o?.visible&&o!==api.scene)o=o.parent;
   const m=mesh.material,map=m.map;
   // Mờ dưới ngưỡng alphaTest thì tấm không còn được vẽ, lớp che cũng phải tắt.
   proxy.visible=o===api.scene&&!!map&&!mesh.userData.skipAO&&m.opacity>=m.alphaTest;
   if(!proxy.visible)continue;
   const {picture,place,lit}=proxy.material.uniforms;lit.value=m.isMeshBasicMaterial?0:1;
   if(map.matrixAutoUpdate)map.updateMatrix();
   picture.value=map;place.value.copy(map.matrix);
   mesh.updateWorldMatrix(true,false);proxy.matrix.copy(mesh.matrixWorld);proxy.matrixWorldNeedsUpdate=true;
  }
 };
}
export async function createV10(p,options={}){
 if(p.v10?.version!==10||!p.performance10)throw Error('Cần kế hoạch đã kiểm V10');
 const api=await createV9(p,{...options,words:[]});
 const syncNormals=actorNormals(api);
 const words=options.words||[],roles=new Map();
 for(const w of words){
   if(w.role==='narrator')continue;
   if(!roles.has(w.role))roles.set(w.role,[]);
   roles.get(w.role).push(w);
 }
 let t=0,s;
 for(const [id,hero] of api.actors){
   const draw=hero.draw,local=roles.get(id)||[],spans=local.map(w=>[w.s,w.e]);
   hero.draw=st=>{
     if(!st)return draw(null);
     const track=s.actors[id].act||{},u=t-s.a/30;
     const motion=play10(st,track,t,u,hero.spec.seed||1,s.wind??0);
     const speaking=local.some(w=>w.s<=t&&t<w.e);
     if(speaking){
       const hit=lipsyncAt(local,spans,t,true);
       st.anim.mouth=hit?.mouth??'flat';st.anim.headDy+=hit?.nod||0;
     }
     // Khớp V14 xoay người theo hướng đi trước, để tay với đồ trong perform10 tính đúng chiều.
     api.dau10?.({id,st,t,u,shot:s});
     api.perform10?.({id,st,track,speaking,t,u,shot:s,motion});
     // Khớp V14 là bước cuối trước khi vẽ. Tập không bật khop14 thì không có hàm này.
     if(api.cuoi10?.({id,st,t,u,shot:s})!==false)draw(st)
   }
 }
 // One shadow caster remains in charge. The other two lights are unshadowed rim and bounce.
 const edge=new T.DirectionalLight(),bounce=new T.PointLight(0xffc594,0,5,2);
 api.scene.add(edge,bounce);
 const pose=tick=>{
   t=tick;s=shotAt(p,Math.min(p.frames-1,Math.floor(t*30+1e-6)));
   const daylight=s.atmosphere==='mountain',wind=wind10(t,s.wind??0);
   edge.position.set(s.side<0?-3:3,3,-2);
   edge.color.set(daylight?'#ffdd9a':'#d2eeff');
   edge.intensity=s.rim??(daylight?1.1+.12*wind.leaves:.42);
   bounce.position.fromArray(s.bounce||[-1.5,1.9,1.3]);bounce.intensity=s.glow??(daylight?.75:.48);
   api.scene.fog=daylight?new T.FogExp2(s.haze||'#ffe4c6',s.density??.048):null;
   api.pose(t);
   syncNormals();
   window.__v9Frame.v10=true;
 };
 // Muốn tính tư thế mà không vẽ thì gọi hàm này. api.pose đứng một mình không đặt giờ và cảnh cho vai V10.
 api.pose10=pose;
 const shutter=i=>shutterV9(p,Math.min(p.frames-1,i));
 api.renderAt=t=>api.frame(t,pose,shutter(Math.round(t*30)));
 api.exportV9=()=>api.exportFrames(p.frames/30,pose,shutter);
 return api;
}
