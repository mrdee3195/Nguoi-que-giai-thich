import {THREE as T,makeChar,faceCamera,lipsyncAt,UNIT} from './dong-co.js';
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';
import {createStage} from './nen.js';
import {fps,shotAt,propAt,cameraAt,actorAt,actingV9,stepV9,shutterV9,gallopV9} from './nhip-v9.js';

const times={
  dawn:   ['#ffd0aa',2.25,'#b6cfff',.80,'#e5b9a8',.16,2.1],
  day:    ['#ffe4b9',3.35,'#e1efff',1.12,'#ffffff',.27,4.5],
  sunset: ['#ffae66',2.58,'#bcafff',.71,'#e3977e',.13,1.4],
  night:  ['#96aeff',.88,'#8faaff',.48,'#233057',.065,3.2]
};
const V=a=>new T.Vector3().fromArray(a);
const limit=x=>T.MathUtils.clamp(x,-1,1);

// Use true perspective depth for the skyline, neighbouring buildings and near frame.
// Clone materials so tint/IBL and reduced texture contrast never leak to foreground props.
export function exteriorV9(parent,layers){
  return layers.map(({object,pos,fine=1})=>{
    object.position.fromArray(pos);parent.add(object);
    object.traverse(node=>{
      if(!node.isMesh)return;
      const adapt=src=>{
        const m=src.clone();m.userData.exterior=true;
        m.normalScale?.multiplyScalar(fine);
        if(m.map && fine<1){
          m.map=m.map.clone();m.map.minFilter=T.LinearMipmapLinearFilter;
          m.map.generateMipmaps=true;m.map.needsUpdate=true;
          m.onBeforeCompile=shader=>{
            shader.fragmentShader=shader.fragmentShader.replace('#include <map_fragment>',
              '#include <map_fragment>\ndiffuseColor.rgb = mix(vec3(.16), diffuseColor.rgb, '+fine.toFixed(4)+');');
          };
          m.customProgramCacheKey=()=>'v9-exterior-'+fine;
        }
        return m;
      };
      node.material=Array.isArray(node.material)?node.material.map(adapt):adapt(node.material);
    });
    return object;
  });
}
export function roundedV9(parent,size,material,radius=.008){
  const mesh=new T.Mesh(new RoundedBoxGeometry(...size,3,Math.min(radius,...size.map(v=>v*.45))),material);
  mesh.castShadow=mesh.receiveShadow=true;parent.add(mesh);return mesh;
}

function lighting(api){
  const {scene,rig,dome}=api,base=new WeakMap();
  const practical=rig.source(scene,[0,2,0],{color:'#ffb469',power:0});
  let previous;
  return s=>{
    if(s===previous)return;
    previous=s;
    const [sun,key,sky,fill,tint,ibl,elevation]=times[s.time],night=s.time==='night';
    const side=s.side<0?-1:1;
    rig.key.position.set(side*3.4,elevation,-2.53);
    rig.key.color.set(sun);rig.key.intensity=key;
    rig.sky.color.set(sky);rig.sky.groundColor.set(night?'#713d63':'#ffd5b8');rig.sky.intensity=fill;
    rig.fill.position.set(-side*2,2,3);rig.fill.color.set(night?'#acc9ff':'#ffeede');
    rig.fill.intensity=night?.29:.65;
    dome.dome.material.color.set(tint);
    practical.position.fromArray(s.lamp??[0,2,0]);
    practical.intensity=s.lamp?(s.watts??(night?4.3:1.1)):0;
    const globalIBL='environmentIntensity' in scene;
    if(globalIBL)scene.environmentIntensity=ibl;
    scene.traverse(node=>{
      for(const m of [node.material].flat()){
        if(!m||!(m.userData.exterior||m.isMeshStandardMaterial))continue;
        if(!base.has(m))base.set(m,{color:m.color.clone(),env:m.envMapIntensity});
        const ref=base.get(m);
        if(m.userData.exterior)m.color.copy(ref.color).multiply(new T.Color(tint));
        if(!globalIBL&&m.isMeshStandardMaterial&&!m.envMap)m.envMapIntensity=ref.env*ibl/.27;
      }
    });
  };
}

// Project from the camera through the actual 3D grip to the 2D character plane.
// Using world x/y alone misses the phone in close or oblique shots.
export function onCardV9(cam,origin,target){
  const center=V(origin),n=cam.position.clone().sub(center);n.y=0;n.normalize();
  const d=V(target).sub(cam.position),den=d.dot(n);
  if(Math.abs(den)<1e-7)throw Error('V9: góc nhìn song song tấm nhân vật');
  const local=d.multiplyScalar(center.clone().sub(cam.position).dot(n)/den).add(cam.position).sub(center);
  const x=local.dot(new T.Vector3(n.z,0,-n.x))/UNIT,y=local.y/UNIT;
  return {x,y,uv:[.5+x/3.4,(.14+y)/4.4]};
}

export async function createV9(plan,{quality='balanced',cast={},words=[],...options}={}){
  if(plan.version!==9||plan.fps!==fps||!plan.frames)throw Error('Cần timeline-v9.json đã biên dịch');
  const api=await createStage({...options,quality,lighting:{indoor:false}});
  const {scene,rig,camera,dome}=api,lights=lighting(api);
  const rooms=new Map(),props=new Map(),actors=new Map();
  function room(id){
    if(!rooms.has(id)){
      const g=new T.Group();g.name=id;scene.add(g);rooms.set(id,g);
    }
    return rooms.get(id);
  }
  for(const id of Object.keys(plan.cast)){
    if(!cast[id]?.body)throw Error('Thiếu CAST.'+id);
    actors.set(id,makeChar(cast[id],scene,{lighting:rig}));
  }
  function prop(id,object,{grip=[0,0,0],normal=[0,0,1],ground,width=.22,depth=.13}={}){
    if(!plan.props[id]||props.has(id))throw Error('Vật không hợp lệ '+id);
    // Asset orientation lives below the pivot. Its origin is the base of the prop.
    const pivot=new T.Group();scene.add(pivot);pivot.add(object);
    const lamp=new T.SpotLight('#91d6ff',0,1.8,1.28,.85,2);
    pivot.add(lamp,lamp.target);
    lamp.position.fromArray(grip).addScaledVector(V(normal).normalize(),.016);
    lamp.target.position.copy(lamp.position).add(V(normal));
    const spot=ground==null?null:api.contact(scene,0,0,width,depth,.32,ground+.001);
    props.set(id,{pivot,grip,normal,lamp,spot,ground});
    return pivot;
  }
  function pose(t){
    const f=Math.min(plan.frames-1,Math.max(0,t*fps));
    const s=shotAt(plan,Math.floor(f+1e-6)),c=cameraAt(s,f);
    camera.position.fromArray(c.eye);camera.lookAt(...c.look);camera.fov=c.fov;
    camera.updateProjectionMatrix();camera.updateMatrixWorld();
    if(!rooms.has(s.room))throw Error('Thiếu phòng '+s.room);
    for(const [id,g] of rooms)g.visible=id===s.room;
    lights(s);
    const active=[];
    for(const id of s.show)if(!props.has(id))throw Error('Chưa dựng '+id);
    for(const [id,b] of props){
      const {pivot,grip,normal,lamp,spot,ground}=b;
      pivot.visible=s.show.includes(id);
      if(spot)spot.visible=pivot.visible;
      if(!pivot.visible)continue;
      const state=propAt(plan,id,f);
      b.state=state;
      pivot.position.fromArray(state.pos);pivot.rotation.y=state.turn;
      const point=pivot.localToWorld(V(grip));
      const direction=V(normal).normalize().applyQuaternion(pivot.quaternion);
      lamp.intensity=.26*state.power;
      if(spot){
        const h=Math.max(0,state.pos[1]-ground);
        spot.position.set(state.pos[0],ground+.001,state.pos[2]);
        spot.material.uniforms.strength.value=.36*Math.exp(-16*h);
        spot.scale.setScalar(1+Math.min(.8,2*h));
      }
      active.push({state,point,direction});
    }
    for(const [id,char] of actors){
      const a=s.actors[id];
      if(!a){char.draw(null);continue}
      const pos=actorAt(a,s,f),flip=a.flip?-1:1,foot=cast[id].foot??2.68;
      const head=V(pos);head.y+=foot*UNIT;
      const acting=actingV9(plan,id,f,e=>{
        let dest=e.target;
        if(typeof dest==='string'){
          if(plan.props[dest])dest=propAt(plan,dest,f).pos;
          else if(s.actors[dest]){
            const q=actorAt(s.actors[dest],s,f);dest=[q[0],q[1]+(cast[dest].foot??2.68)*UNIT,q[2]];
          }else return [0,0];
        }
        const d=V(dest).sub(head).applyQuaternion(camera.quaternion.clone().invert());
        return [flip*limit(d.x*2),limit(-d.y*2)];
      });
      const moved=V(pos).sub(V(a.pos));
      const gait=a.to?stepV9(moved.applyQuaternion(camera.quaternion.clone().invert()).x*flip):{};
      const anim={...gait,...acting.anim,shoes:cast[id].shoes??'#394057'};
      anim.headDy+=gait.headDy??0;
      const mouth=lipsyncAt(words,a.speech,t,plan.series?.endsWith('-vi'));
      if(mouth)anim.mouth=mouth.mouth;
      const lightV8={nightMix:Number(s.time==='night'),direction:s.side<0?-1:1,phone:0,screen:a.screen??0};
      for(const {state,point,direction} of active){
        const hit=onCardV9(camera,pos,point.toArray());
        if(state.owner===id){
          anim['hand'+state.side]=[flip*hit.x,-hit.y,state.weight];
          anim.bend=limit(hit.x)*flip*.065*state.weight;
        }
        const ray=head.clone().sub(point),dist=ray.length();
        const power=state.power*Math.max(0,direction.dot(ray.normalize()))/(1+dist*dist*3);
        if(power>lightV8.phone){lightV8.uv=hit.uv;lightV8.phone=power}
      }
      char.draw({x:pos[0],y:pos[1],z:pos[2],expr:acting.expr??a.expr,pose:a.pose,
        back:a.back,flip:a.flip,anim,lightV8});
    }
    const gallops={};
    for(const g of plan.gallops??[]){
      if(f<g.a||f>=g.b)continue;
      const distance=(f-g.a)/fps*g.speed;
      gallops[g.id]={distance,...gallopV9(distance,g.stride)};
    }
    api.animate?.({t,f,shot:s,actors,props,gallops});
    const [,key,,sky,tint]=times[s.time];
    if(!rig.key.visible||!rig.sky.visible||!rig.fill.visible||!rig.key.castShadow||
       !api.renderer.shadowMap.enabled||rig.key.parent!==scene||rig.sky.parent!==scene||
       rig.fill.parent!==scene||rig.key.intensity!==key||rig.sky.intensity!==sky||
       dome.dome.material.color.getHex()!==new T.Color(tint).getHex())
      throw Error('Đèn V9 bị tắt hoặc ghi đè ở cảnh '+s.id+' tại khung '+Math.round(f));
    window.__v9Frame={engine:plan.engine,shot:s.id,time:s.time,frame:Math.round(f)};
    faceCamera(scene,camera);
  }
  console.info('V9',quality,plan.shots.map(s=>[s.id,s.room,s.time]));
  return Object.assign(api,{room,prop,actors,props,pose,plan,
    renderAt(t){return api.frame(t,pose,shutterV9(plan,Math.round(t*fps)))},
    exportV9(){return api.exportFrames(plan.frames/fps,pose,i=>shutterV9(plan,i))}
  });
}
