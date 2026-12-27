import {THREE as T} from '../dong-co.js';
import {bamboo10,hills10,random10} from '../thien-nhien-v10.js';

// Static geometry shares a single instanced draw per batch. All motion is absolute-time.
export function repeat(parent,geometry,material,transforms){
 const m=new T.InstancedMesh(geometry,material,transforms.length);
 transforms.forEach(([x,y,z,ry=0],i)=>m.setMatrixAt(i,new T.Matrix4().makeRotationY(ry).setPosition(x,y,z)));
 m.castShadow=m.receiveShadow=true;parent.add(m);return m;
}
export function lod(parent,levels){
 const root=new T.LOD();
 for(const [object,meters] of levels)root.addLevel(object,meters);
 parent.add(root);return root;
}
const matte=color=>new T.MeshStandardMaterial({color,roughness:.83});
function landscape(id){
 const root=new T.Group(),tick=[];
 if(id==='gallery'){
   const wood=matte('#674637');
   repeat(root,new T.BoxGeometry(.18,4,.18),wood,Array.from({length:12},(_,i)=>[(i%2?1:-1)*2.3,2,1-1.6*(i>>1)]));
   repeat(root,new T.BoxGeometry(5,.14,.24),wood,Array.from({length:6},(_,i)=>[0,3.34,1-1.6*i]));
   repeat(root,new T.BoxGeometry(5,.08,.36),matte('#aa7752'),Array.from({length:36},(_,i)=>[0,-.04,3-.37*i]));
 }else{
   repeat(root,new T.BoxGeometry(18,.15,12),matte('#788665'),[[0,-.075,-2]]);
   if(id==='grove')for(let i=0;i<8;i++)tick.push(bamboo10(root,{seed:i+4,x:(i%2?1:-1)*(1.2+i*.19),z:-.4-i*.74,count:5}));
   const green=matte('#365749');
   for(let i=0;i<20;i++){
     const rock=lod(root,[[new T.Mesh(new T.DodecahedronGeometry(.47,1),green),0],[new T.Mesh(new T.IcosahedronGeometry(.47,0),green),5]]);
     rock.position.set(-9+i,.1,-4-Math.sin(i));rock.scale.set(1,.4+Math.cos(i)*.2,1);
   }
 }
 tick.push(hills10(root));return {root,tick:t=>tick.forEach(fn=>fn(t))};
}
function particles(scene){
 const n=420,geometry=new T.BufferGeometry(),pos=new T.BufferAttribute(new Float32Array(n*3),3);
 geometry.setAttribute('position',pos);
 const mat=new T.PointsMaterial({transparent:true,opacity:.73,depthWrite:false});
 const points=new T.Points(geometry,mat);points.frustumCulled=false;scene.add(points);
 const rnd=random10(142),data=Array.from({length:n},()=>[rnd()*10-5,rnd()*6,rnd()*8-6,rnd()]);
 return (t,w,speed)=>{
   points.visible=['snow','rain','leaves'].includes(w);if(!points.visible)return;
   mat.color.set(w==='leaves'?'#ffb06e':'#e2f2ff');mat.size=w==='leaves'?.045:w==='rain'?.012:.022;
   data.forEach(([x,y,z,r],i)=>pos.setXYZ(i,x+Math.sin(t*.83+i)*speed,y-(t*(w==='rain'?4.8:.54)*(1+r*.3)+y)%6+3-y+3,z));
   pos.needsUpdate=true;
 };
}
export function environment(api){
 const rooms=new Map(),decor=new Map(),materials=new Map(),drift=particles(api.scene);
 const materialsByModel=new Map();
 async function prepare(s){
   const e=s.studio||{},room=e.room;
   if(room&&room!=='original'&&!rooms.has(room)){
     const state=landscape(room);rooms.set(room,state);state.root.visible=false;api.scene.add(state.root);
   }
   for(const o of e.decor||[]){
     if(o.material&&!materials.has(o.material))materials.set(o.material,await api.surface(o.material));
     const key=s.id+'|'+o.id+'|'+o.file;
     if(decor.has(key))continue;
     const parent=new T.Group();parent.visible=false;
     const {pivot}=await api.model(o.file,parent,{height:1});
     pivot.traverse(node=>{if(node.isMesh)materialsByModel.set(node,node.material)});
     api.scene.add(parent);decor.set(key,parent);
   }
 }
 function show(s,t){
   const e=s.studio||{};
   for(const [k,obj] of rooms){obj.root.visible=e.room===k;if(obj.root.visible)obj.tick(t)}
   if(e.room&&e.room!=='original')api.room(s.room).visible=false;
   for(const obj of decor.values())obj.visible=false;
   for(const item of e.decor||[]){
     const key=s.id+'|'+item.id+'|'+item.file,g=decor.get(key);
     if(!g)continue;
     g.position.fromArray(item.pos);g.scale.setScalar(item.size);g.rotation.y=item.turn*Math.PI/180;g.visible=true;
     g.traverse(node=>{if(node.isMesh)node.material=materials.get(item.material)||materialsByModel.get(node)});
   }
   drift(t,e.weather,e.wind??.35);
 }
 return {prepare,show,decor};
}
// Optional rack focus. Preserve the normal graded image and use the actual scene depth.
export function focusPass(api){
 let tex=null,rt,quad;
 const scene=new T.Scene(),ortho=new T.OrthographicCamera(-1,1,1,-1,0,1);
 return (distance,draw)=>{
   if(!distance)return draw();
   const {renderer:r,camera:c}=api;
   const w=r.domElement.width,h=r.domElement.height;
   if(!tex){
     tex=new T.FramebufferTexture(w,h);tex.minFilter=T.LinearFilter;
     rt=new T.WebGLRenderTarget(w,h,{depthTexture:new T.DepthTexture(w,h)});
     quad=new T.Mesh(new T.PlaneGeometry(2,2),new T.ShaderMaterial({
       uniforms:{pic:{value:tex},dep:{value:rt.depthTexture},nf:{value:new T.Vector2(c.near,c.far)},focus:{value:distance}},
       vertexShader:'varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}',
       fragmentShader:`uniform sampler2D pic,dep;uniform vec2 nf;uniform float focus;varying vec2 v;
       void main(){float z=texture2D(dep,v).x;float d=nf.x*nf.y/(nf.y-z*(nf.y-nf.x));
        float k=min(.004,abs(1.-focus/max(.01,d))*.005);
        vec3 col=texture2D(pic,v).rgb*3.;
        for(int i=0;i<18;i++){float a=float(i)*2.4;vec2 v2=v+k*sqrt(float(i)/18.)*vec2(cos(a),sin(a)*.5625);
         col+=texture2D(pic,v2).rgb;}
        gl_FragColor=vec4(col/21.,1.);}`
     }));scene.add(quad);
   }
   r.setRenderTarget(rt);r.clear();r.render(api.scene,c);r.setRenderTarget(null);
   draw();r.copyFramebufferToTexture(new T.Vector2(0,0),tex);
   quad.material.uniforms.focus.value=distance;r.render(scene,ortho);
 };
}
