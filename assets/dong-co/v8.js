// Three r160 / r187. Each scene owns its lights. No changes to global colour management.
import * as T from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';

const rigs = new WeakMap(), cards = new WeakMap();
const fragment = `
{
  vec2 uv = vMapUv;
  float side = smoothstep(-.19,.185,(uv.x-.5)*v8Light.x);
  float top = smoothstep(.17,.95,uv.y);
  vec3 base = diffuseColor.rgb;
  float ink = smoothstep(.002,.09,max(base.r,max(base.g,base.b)));
  float rim = 0.;
  for(int j=1; j<=6; j++){
    float f=float(j);
    vec2 offset=vec2(v8Light.x*.0028,.0019)*f;
    rim+=(1.-texture2D(map,uv+offset).a)*(7.-f)/21.;
  }
  vec3 c = base*mix(vec3(.64,.68,.82),vec3(1.18,1.03,.88),side)*(.73+.35*top);
  vec3 edge=vec3(.89,.53,.22);
  if(v8Light.y>.5){
    c=base*mix(vec3(.17,.195,.345),vec3(.38,.35,.58),side);
    c+=vec3(1.,.43,.12)*base*(1.-side)*top*.84*(1.-v8Light.z);
    edge=mix(vec3(1.,.47,.13),vec3(.17,.58,1.),v8Light.z);
  }
  c+=v8Light.z*vec3(.39,.59,.86)*(.065+base)*(.25+.76*side)*(.3+1.3*(1.-top));
  vec2 d=(uv-v8Phone.xy)*5.;
  c+=v8Phone.z*exp(-dot(d,d))*mix(vec3(.027,.068,.106),vec3(.46,.73,1.),v8Light.y)*(base+.055);
  // Preserve V7 silhouette, facial detail and shadow response on Lambert cards.
  c=mix(c,outgoingLight,v8Light.w);
  c+=edge*rim*(.135+.37*top)*(.45+.55*ink);
  vec3 hi=max(c-.76,vec3(0.));
  outgoingLight=min(c,vec3(.76))+hi/(1.+hi*4.);
}
#include <opaque_fragment>`;

function bindCard(mesh,night,side,opts){
  const m=mesh.material;
  if(!m.map || !(m.isMeshBasicMaterial || m.isMeshLambertMaterial)) throw Error('V8 expects a textured Basic or Lambert character');
  let u=cards.get(m);
  if(!u){
    u={v8Light:{value:new T.Vector4()},v8Phone:{value:new T.Vector3()}};
    const before=m.onBeforeCompile, key=m.customProgramCacheKey();
    m.customProgramCacheKey=()=>key+'-light-v8';
    m.onBeforeCompile=function(s,renderer){
      before.call(this,s,renderer);
      if(!s.fragmentShader.includes('#include <opaque_fragment>')) throw Error('V8 shader chunk missing');
      Object.assign(s.uniforms,u);
      s.fragmentShader='uniform vec4 v8Light; uniform vec3 v8Phone;\n'+s.fragmentShader.replace('#include <opaque_fragment>',fragment);
    };
    cards.set(m,u); m.needsUpdate=true;
  }
  u.v8Light.value.set(side,Number(night),0,m.isMeshLambertMaterial?.34:0);
  if(!opts.twin){
    mesh.castShadow=opts.castShadow!==false;
    m.shadowSide=T.DoubleSide;
  }
  const set=({phone=0,screen=0,uv=[.636,.542],nightMix=Number(night),direction=side}={})=>{
    u.v8Light.value.x=direction;
    u.v8Light.value.y=nightMix;
    u.v8Phone.value.set(uv[0],uv[1],T.MathUtils.clamp(Number(phone),0,1));
    u.v8Light.value.z=T.MathUtils.clamp(Number(screen),0,1);
  };
  set(opts);
  return set;
}

export function createLightRig(scene,renderer,{night=false,side=1,key,sky,environment,indoor=true}={}){
  if(rigs.has(scene)) return rigs.get(scene);
  const sign=side<0?-1:1;
  const existing=[];
  scene.traverseVisible(o=>{if(o.isLight && o.castShadow)existing.push(o)});
  key??=existing[0]??scene.children.find(o=>o.isDirectionalLight);
  if((key&&!key.isDirectionalLight)||existing.some(l=>l!==key)) throw Error('V8 requires one directional shadow source');
  sky??=scene.children.find(o=>o.isHemisphereLight);
  const add=(o,x=0,y=0,z=0)=>{o.position.set(x,y,z);scene.add(o);return o};
  key??=add(new T.DirectionalLight());
  sky??=add(new T.HemisphereLight());
  sky.intensity=night?.54:1.14;
  sky.color.set(night?'#91aeff':'#e1efff');
  sky.groundColor.set(night?'#774272':'#ffd5b8');
  key.position.set(sign*3.4,4.5,-2.53);
  key.color.set(night?'#9baeff':'#ffe0ae');
  key.intensity=night?.99:3.7;
  key.castShadow=true;
  if(key.shadow.mapSize.x<2048)key.shadow.mapSize.set(2048,2048);
  Object.assign(key.shadow,{radius:4,normalBias:.009,bias:-.00035});
  renderer.shadowMap.enabled=true;
  const fill=add(new T.DirectionalLight(night?'#93bfff':'#ffeede',night?.36:.73),-sign*2,2,3);
  if(environment)scene.environment=environment;
  if('environmentIntensity' in scene)scene.environmentIntensity=night?.14:.27;
  if(indoor&&!night)add(new T.PointLight('#ffe2b1',3.7,6),sign*1.32,2.42,-1.9);
  let radial;
  function softMap(){
    if(radial)return radial;
    const c=document.createElement('canvas'); c.width=c.height=128;
    const g=c.getContext('2d'),grad=g.createRadialGradient(64,64,0,64,64,64);
    grad.addColorStop(0,'#fff');grad.addColorStop(.43,'#ffffff62');grad.addColorStop(1,'#ffffff00');
    g.fillStyle=grad;g.fillRect(0,0,128,128);
    return radial=new T.CanvasTexture(c);
  }
  const rig={key,sky,fill,
    card:(mesh,opts={})=>bindCard(mesh,night,sign,opts),
    source(parent,xyz,{color='#91d6ff',power=.55,size=0}={}){
      const lamp=new T.PointLight(color,power,4);
      parent.add(lamp);lamp.position.fromArray(xyz);
      if(size>0){
        const halo=new T.Sprite(new T.SpriteMaterial({map:softMap(),color,opacity:.3,transparent:true,blending:T.AdditiveBlending,depthWrite:false}));
        halo.scale.set(size,size,1);lamp.add(halo);
      }
      return lamp;
    },
    contact(parent,xyz,w,d,opacity=.38){
      const o=new T.Mesh(new T.PlaneGeometry(w,d),new T.MeshBasicMaterial({color:0x160f21,map:softMap(),opacity,transparent:true,depthWrite:false}));
      o.position.fromArray(xyz);o.rotation.x=-Math.PI/2;parent.add(o);return o;
    },
    // A shadow-only window frame. Place between the key light and the receiving surface.
    window(parent,xyz,w,h,angle=0){
      const frame=new T.Group();parent.add(frame);frame.position.fromArray(xyz);frame.rotation.y=angle;
      const mat=new T.MeshBasicMaterial({colorWrite:false,depthWrite:false});
      for(const [x,y,a,b] of [[-w/6,0,.054,h],[w/6,0,.054,h],[0,h*.17,w,.05]]){
        const bar=new T.Mesh(new T.BoxGeometry(a,b,.035),mat);
        bar.position.set(x,y,0);bar.castShadow=true;frame.add(bar);
      }
      return frame;
    },
    dust(parent,xyz,extent,count=64){
      const a=new Float32Array(count*3);
      for(let i=0;i<a.length;i++)a[i]=((i*.61803399+Math.sin(i*31)*.1)%1-.5)*extent[i%3];
      const g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(a,3));
      const motes=new T.Points(g,new T.PointsMaterial({size:.012,color:0xffe8b3,opacity:.32,transparent:true,depthWrite:false,map:softMap()}));
      motes.position.fromArray(xyz);parent.add(motes);
      return t=>{motes.position.y=xyz[1]+.056*Math.sin(t*.64);motes.position.x=xyz[0]+.038*Math.cos(t*.8)};
    },
    update(){renderer.shadowMap.needsUpdate=true}
  };
  rigs.set(scene,rig);
  return rig;
}

// Reuse the returned target across rooms and dispose it once the last room is retired.
export function roomReflections(renderer){
  const pmrem=new T.PMREMGenerator(renderer),room=new RoomEnvironment(renderer);
  try{return pmrem.fromScene(room,.04)}
  finally{room.dispose();pmrem.dispose()}
}

// The chapter 12 viewer only serves this module path. Preserve both historical exports.
export {createLightRig as createLightV8, roomReflections as roomReflectionsV8};
