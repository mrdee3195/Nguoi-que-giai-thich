import {THREE,setup,makePost,makePureskyDome,makeKeyLight,oneShadowCheck} from './dong-co.js';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {clone} from 'three/addons/utils/SkeletonUtils.js';
const root = new URL('../tai-nguyen/', import.meta.url);
const src = path => new URL(path,root).href;
const profiles = {
  proxy:   {scale:.5,samples:0,shadow:1024,ao:0},
  preview: {scale:1,samples:0,shadow:2048,ao:0},
  balanced:{scale:1,samples:4,shadow:4096,ao:.5},
  final:   {scale:2,samples:0,shadow:4096,ao:.5}
};
const maps = {wood_floor_deck:'4k',castle_brick_01:'2k',cobblestone_05:'2k',
  white_plaster_rough_01:'2k',concrete_floor_02:'2k',fabric_pattern_07:'2k'};
const daylight = 'kloofendal_48d_partly_cloudy_puresky';

export async function createStage({lighting={},quality='balanced',sky=daylight,exposure=1,shadowSize=6,
                                ao=true,fov=36,near=.05,far=180}={}) {
  const config=profiles[quality];
  if(!config) throw Error('Unknown quality: '+quality);
  const {renderer,scene}=setup({ibl:false,exposure});
  const cap=renderer.capabilities;
  const aniso=Math.min(16,cap.getMaxAnisotropy());
  const scale=config.scale;
  renderer.setSize(1080*scale,1920*scale,false);
  const camera=new THREE.PerspectiveCamera(fov,9/16,near,far);
  scene.add(camera);
  const samples=Math.min(config.samples,cap.maxSamples||0);
  const post=makePost(renderer,scene,camera,{samples,ssao:ao && config.ao>0,aoScale:config.ao,
    ssaoSamples:16,ssaoRadius:.22,ssaoMin:.002,ssaoMax:.14,bloom:.065,bloomThreshold:1.22});
  const light=makeKeyLight(scene,{size:shadowSize,mapSize:Math.min(cap.maxTextureSize,config.shadow),
    intensity:2.05,color:'#fff0d9',pos:[-4,7,3]});
  light.shadow.normalBias=.006;
  light.shadow.bias=-.00012;
  const fill=new THREE.HemisphereLight('#e4efff','#c39770',.65);
  scene.add(fill);
  const hiSky=sky===daylight && !['preview','proxy'].includes(quality);
  const dome=await makePureskyDome(renderer,scene,sky,{
    baseUrl:src(hiSky?'v6/4k/hdri':'polyhaven/hdri'),resolution:hiSky?'4k':'2k',
    radius:far*.9,drift:0,loadIbl:true});
  if(!dome.envTex) throw Error('Missing IBL: '+sky);
  dome.apply(scene);
  dome.dome.userData.skipAO=true;
  const rig=lighting ? (await import('./v8.js')).createLightRig(scene,renderer,{
    ...lighting,key:light,sky:fill
  }) : null;
  const textures=new THREE.TextureLoader(), loader=new GLTFLoader();
  const cache=new Map();
  function cached(url,load) {
    if(!cache.has(url)) cache.set(url,load(url).catch(err=>{cache.delete(url);throw err}));
    return cache.get(url);
  }
  async function surface(id,{repeat=[1,1],color=0xffffff,normal=.6,roughness=.88,
                          metalness=0,env=.48,detail=maps[id]||'1k'}={}) {
    const resolution=['preview','proxy'].includes(quality)?'1k':detail;
    const get=async name=>{
      // This weave supplies a neutral mask instead of a diffuse map. Dye with color.
      if(id==='fabric_pattern_07'&&name==='Diffuse')name='AO';
      const low=resolution==='1k';
      const path=(low?'polyhaven':'v6/'+resolution)+'/textures_pbr/'+id+'/'+name+'.jpg';
      const url=src(path);
      const tex=await cached(url,async u=>{
        const t=await textures.loadAsync(u);
        if(name==='Diffuse') t.colorSpace=THREE.SRGBColorSpace;
        t.anisotropy=aniso;
        t.wrapS=t.wrapT=THREE.RepeatWrapping;
        return t;
      });
      const copy=tex.clone();
      copy.repeat.set(...repeat);
      return copy;
    };
    const [map,normalMap,roughnessMap]=await Promise.all(['Diffuse','nor_gl','Rough'].map(get));
    return new THREE.MeshStandardMaterial({map,normalMap,roughnessMap,color,
      normalScale:new THREE.Vector2(normal,normal),roughness,metalness,envMapIntensity:env});
  }

  // Clones preserve rig hierarchies, share GPU buffers and keep independent motion.
  async function model(file,parent=scene,{position=[0,0,0],height,env=.55,aoStrength=.72}={}) {
    const url=src(file);
    const asset=await cached(url,u=>loader.loadAsync(u));
    const object=clone(asset.scene);
    const pivot=new THREE.Group();
    pivot.add(object);
    const bounds=new THREE.Box3().setFromObject(object);
    if(bounds.isEmpty())throw Error('Empty asset '+file);
    const mid=bounds.getCenter(new THREE.Vector3());
    object.position.sub(new THREE.Vector3(mid.x,bounds.min.y,mid.z));
    if(height) pivot.scale.setScalar(height/(bounds.max.y-bounds.min.y));
    pivot.position.set(...position);
    const local=new Map();
    function material(m){
      if(local.has(m))return local.get(m);
      const copy=m.clone();
      if('envMapIntensity' in copy)copy.envMapIntensity=env;
      if(copy.aoMap)copy.aoMapIntensity=aoStrength;
      for(const t of Object.values(copy))if(t?.isTexture)t.anisotropy=aniso;
      local.set(m,copy);
      return copy;
    }
    object.traverse(o=>{
      if(!o.isMesh)return;
      o.castShadow=o.receiveShadow=true;
      o.material=Array.isArray(o.material)?o.material.map(material):material(o.material);
    });
    parent.add(pivot);
    const mixer=new THREE.AnimationMixer(object);
    return {pivot,object,mixer,clips:asset.animations,play(index=0){
      if(!asset.animations[index])throw Error('Clip unavailable: '+index);
      return mixer.clipAction(asset.animations[index]).play();
    }};
  }
  // Grounding for feet/wheels. Parent should be the ground plane's local frame.
  function contact(parent,x,z,width,depth,strength=.26,y=.001){
    const material=new THREE.ShaderMaterial({transparent:true,depthWrite:false,
      uniforms:{strength:{value:strength}},
      vertexShader:'varying vec2 v; void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      fragmentShader:'varying vec2 v;uniform float strength;void main(){float r=length(v-.5)*2.;gl_FragColor=vec4(.035,.019,.012,strength*(1.-smoothstep(.0,1.,r)));}'});
    const spot=new THREE.Mesh(new THREE.PlaneGeometry(width,depth),material);
    spot.rotation.x=-Math.PI/2;spot.position.set(x,y,z);parent.add(spot);
    return spot;
  }
  const canvas=document.createElement('canvas');
  canvas.width=quality==='proxy'?540:1080;canvas.height=quality==='proxy'?960:1920;
  const ctx=canvas.getContext('2d',{alpha:false});
  ctx.imageSmoothingEnabled=true;ctx.imageSmoothingQuality='high';
  // Samples require absolute-time animation; set shutter=0 for cuts and crisp text.
  function frame(t,pose,{shutter=0,taps=3,draw=()=>post.render()}={}){
    if(shutter<0||shutter>1||!Number.isInteger(taps)||taps<1||taps>8)throw Error('Bad shutter/taps');
    const n=shutter?taps:1;
    for(let i=0;i<n;i++){
      const time=Math.max(0,t+((i+.5)/n-.5)*shutter/30);
      dome.update(time);pose(time);rig?.update();draw(time);
      ctx.globalAlpha=1/(i+1);
      ctx.drawImage(renderer.domElement,0,0,canvas.width,canvas.height);
    }
    ctx.globalAlpha=1;
    return canvas;
  }
  function check(){
    oneShadowCheck(scene);
    return {quality,aniso,samples,shadow:light.shadow.mapSize.x,ssao:!!(ao&&config.ao),
      render:[renderer.domElement.width,renderer.domElement.height],output:[canvas.width,canvas.height],
      sky:dome.dome.material.map.image.width,textures:renderer.info.memory.textures};
  }
  // Use the existing local may-chu.py with an empty frame folder for each export.
  async function save(index){
    if(!Number.isInteger(index)||index<0)throw Error('Expected frame index');
    const blob=await new Promise(resolve=>canvas.toBlob(resolve,'image/jpeg',.97));
    if(!blob)throw Error('Could not encode frame');
    const res=await fetch('/save?name=f'+String(index).padStart(4,'0')+'.jpg',{method:'POST',body:blob});
    if(!res.ok)throw Error('Frame write failed '+index);
  }
  // For render.mjs. Load one shot group per page if a large job approaches the VRAM limit.
  async function exportFrames(duration,pose,options={}){
    const params=new URLSearchParams(location.search);
    if(!params.has('render'))throw Error('Use render.mjs for frame export');
    const first=Number(params.get('from')??0);
    const count=Math.round(duration*30);
    const last=Number(params.get('to')??count-1);
    try {
      if(![first,last,count].every(Number.isSafeInteger)||first<0||last<first||last>=count)
        throw Error('Invalid 30fps frame range');
      if(!oneShadowCheck(scene))throw Error('Multiple hard lights');
      const ranges=window.__mrdeeRanges||[[first,last]];
      for(const [start,end] of ranges)for(let i=start;i<=end;i++){
        frame(i/30,pose,typeof options==='function'?options(i):options);
        await save(i);
        document.title='frame '+i;
      }
      document.title='done';
    }catch(err){document.title='error: '+err.message;throw err}
  }
  return {scene,camera,light,fill,rig,renderer,dome,post,surface,model,contact,frame,canvas,check,save,exportFrames};
}
