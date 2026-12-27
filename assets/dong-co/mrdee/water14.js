// V14 · Shader từ tập 15. Mỗi nhóm có đồng hồ tuyệt đối khi tua và xuất khung rời.
import * as T from 'three';
function rnd(seed){return ()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296)}
const PI=Math.PI,TAU=2*PI,{sin,cos,exp,hypot}=Math;
function step(a,b,x){const u=Math.max(0,Math.min(1,(x-a)/(b-a)));return u*u*(3-2*u)}
function texture(bytes,w,h,wrap=false){
 const m=new T.DataTexture(bytes,w,h,T.RGBAFormat);
 if(wrap)m.wrapS=m.wrapT=T.RepeatWrapping;
 m.generateMipmaps=true;m.minFilter=T.LinearMipmapLinearFilter;m.magFilter=T.LinearFilter;m.needsUpdate=true;
 return m;
}
// Vân sóng tuần hoàn nhiều tỉ lệ. Giữ cùng hạt ngẫu nhiên khi tua hình.
function noiseMap(){
 const n=256,r=rnd(1615),a=new Uint8Array(n*n*4);
 for(let c=0;c<4;c++){
   const f=8<<c,g=Float32Array.from({length:f*f},()=>r()),at=(i,j)=>g[(j%f)*f+i%f];
   for(let j=0;j<n;j++)for(let i=0;i<n;i++){
     const x=i*f/n,z=j*f/n,u=x|0,v=z|0,k=step(0,1,x-u),q=step(0,1,z-v);
     a[(j*n+i)*4+c]=255*((1-q)*((1-k)*at(u,v)+k*at(u+1,v))+q*((1-k)*at(u,v+1)+k*at(u+1,v+1)));
   }
 }
 return texture(a,n,n,true);
}
// Hàm dòng quanh đá gần mặt nước. Kênh màu lưu độ lệch, khoảng cách mép đá và vệt sau đá.
function field(g,ice){
 const rocks=g.children.filter(o=>o.geometry?.type==='DodecahedronGeometry').map(o=>{
   const b=o.geometry;o.geometry.computeBoundingBox();
   const v=b.boundingBox.getSize(new T.Vector3());
   return {x:o.position.x,z:o.position.z,r:v.x*.474};
 }).filter(o=>o.r>.06&&o.z>-5&&o.z<2.95);
 const w=360,h=576,bin=new Uint8Array(w*h*4);
 for(let j=0;j<h;j++)for(let i=0;i<w;i++){
   const x=(i+.5)/w*4-2,z=(j+.5)/h*7-4.8;
   let bend=0,dist=5,wake=0,offset=0;
   for(const o of rocks){
     const dx=x-o.x,dz=(z-o.z)*1.23,r=o.r;
     if(Math.abs(dx)>3.6*r+.15||dz< -3.5*r||dz>4.5*r)continue;
     const d=hypot(dx,dz),v=d-r;
     const k=r*r/Math.max(d*d,r*r)*(1-step(1.4,3.5,d/r));
     bend-=k*dx;offset+=.38*k*dz;
     dist=Math.min(dist,v);
     if(dz>0){
       const q=dz/r,tail=(Math.abs(dx)/r-.8-.10*q);
       wake=Math.max(wake,(1-step(.8,4.4,q))*exp(-tail*tail*11));
     }
   }
   const idx=(j*w+i)*4;
   const store=v=>Math.round(255*Math.min(1,Math.max(0,v)));
   bin[idx]=store(.5+.88*bend);bin[idx+1]=store((dist+.024)*3.2);
   bin[idx+2]=store(wake);bin[idx+3]=store(.5+1.4*offset);
 }
 return {map:texture(bin,w,h),rocks};
}
const decl=String.raw`
 uniform vec4 hyd; // accumulated travel, time, active force, current speed
 uniform vec4 scoop; // xz spoon, orbit angle, velocity
 uniform sampler2D eddies;
 uniform sampler2D banks;
 varying vec2 streamPos;
 varying float relief;
 mat2 twist(float a){ float s=sin(a),c=cos(a);return mat2(c,s,-s,c); }
`;
const elevation=String.raw`
 #include <begin_vertex>
 vec2 pt=vec2(position.x,-position.y);
 streamPos=pt;
 float h=0.;
 #ifdef MUD
   vec2 d=pt-vec2(.018,.061);
   float rad=length(d);
   float th=atan(d.y,d.x+.000001);
   float dist=length(pt-scoop.xy);
   h=-.034*exp(-rad*rad*21.)*hyd.z;
   h+=.008*hyd.z*sin(3.*th-3.*hyd.x-19.*rad)*exp(-3.7*rad);
   h+=.009*sin(dist*68.-hyd.y*8.)*exp(-6.*abs(dist-.105))*scoop.w;
   h+=.0025*sin(rad*35.-hyd.y*3.)*hyd.z;
 #else
   float lane=pt.x+.03*sin(4.*pt.y-hyd.x*2.);
   float front=pt.y-hyd.x;
   h=.0044*sin(20.*front+3.4*sin(7.*lane))+.0033*sin(10.*lane-36.*front+1.4*sin(14.*lane));
   h+=.0018*sin(32.*pt.x+22.*pt.y-hyd.x*9.);
 #endif
 relief=h;transformed.z=h;
`;
const surface=String.raw`
 vec2 pt=streamPos;
 float now=hyd.y;
 float travel=hyd.x;
 vec3 sparkle=vec3(0.);
 #ifdef MUD
   vec2 d=pt-vec2(.018,.061);
   float r=length(d),ang=atan(d.y,d.x+.000001);
   float force=hyd.z;

   // Vùng trong cuộn nhanh, động lượng giảm dần về bờ. Mảng bùn nhỏ trôi chậm hơn lõi.
   float phi=ang-travel*(.58-.28*smoothstep(.105,.69,r));
   vec2 st=twist(-travel*.257)*d;
   vec2 warp=texture2D(eddies,st*.40+vec2(.005*now,0.)).rg-.5;
   float radial=r+dot(warp,vec2(.039,.018));
   vec2 spun=twist(3.3*radial+.15*warp.x)*st;
   vec4 grain=texture2D(eddies,spun*.72+warp*.024);
   float strand=2.*phi+10.*radial+1.2*(grain.r-.5)+.27*(grain.g-.5);
   float band=sin(strand);
   float fine=sin(2.*strand+4.*grain.r+1.5*grain.g);
   float vortex=force*exp(-3.1*r*r)*smoothstep(.008,.095,r);
   vec2 olduv=vMapUv+vec2(st.x-d.x,d.y-st.y)*vec2(.023,.013);
   vec3 base=texture2D(map,olduv+warp*.004).rgb;
   float clay=clamp(.41+.29*band+.52*(grain.r-.5)+.17*(grain.g-.5)+.06*fine,0.,1.);
   vec3 pigment=mix(vec3(.098,.032,.014),vec3(.48,.21,.072),clay);
   base=mix(base*.86,pigment,clamp(.22+vortex*.83,0.,1.));
   base*=1.-.51*exp(-r*r*35.)*force;
   float f1=(1.-smoothstep(.06,.29,abs(fine-.68)))*smoothstep(.35,.84,grain.g)*vortex;
   float f2=pow(max(band,0.),9.)*smoothstep(.20,.86,grain.g)*vortex;
   vec2 rel=pt-scoop.xy;
   float ahead=dot(rel,vec2(-sin(scoop.z),cos(scoop.z)));
   float hull=length(rel/vec2(.102,.125));
   float wave=1.-smoothstep(.0,.27,abs(hull-1.06-.05*grain.g));
   float trail=mod(scoop.z-ang+6.283185,6.283185);
   float line=abs(r-length(scoop.xy-vec2(.018,.061))-.069-.057*trail+.014*warp.x);
   float curl=(1.-smoothstep(.001,.023,line))*exp(-.83*trail)*smoothstep(0.,.27,trail)*scoop.w;
   float wake=wave*(.27+.6*smoothstep(-.02,.08,ahead))*(.21+.79*scoop.w)+curl*(.52+.46*grain.g);
   float ripple=pow(.5+.5*sin(62.*radial-5.1*now+1.6*grain.r),8.)*smoothstep(.22,.38,r)*exp(-2.1*r)*force;
   sparkle=vec3(1.,.69,.34)*(wake*.39+f1*.055+f2*.20+ripple*.21);
   diffuseColor.rgb*=base;
 #else
   vec2 uvField=(pt+vec2(2.,4.8))/vec2(4.,7.);
   vec4 flow=texture2D(banks,uvField);
   float bank=flow.g*.3125-.024,foam=flow.b;
   float path=pt.x+(flow.r-.5)/.88;
   float down=pt.y+(flow.a-.5)/1.4;
   float drift=down-travel;
   vec2 ribbon=vec2(path+.023*sin(4.7*drift+2.3*path),drift);
   vec4 slow=texture2D(eddies,ribbon*vec2(.52,.164));
   vec4 fine=texture2D(eddies,ribbon*vec2(.72,.251)+.036*(slow.rg-.5)+vec2(.0,.035*now));
   vec2 distort=vec2(slow.g-.5,fine.g-.5)*.005+vec2(.003,relief*.4);
   vec3 bed=texture2D(map,vMapUv+distort).rgb;
   // Nhiều mẫu dọc hướng chảy trong thời gian màn trập để vệt bọt không chớp.
   vec2 uv=vec2(path*.55,down*.74-travel*.667)+.035*slow.rg;
   vec2 blur=vec2(0.,hyd.w*.013);
   vec4 glint=.4*texture2D(eddies,uv)+.3*(texture2D(eddies,uv+blur)+texture2D(eddies,uv-blur));
   float swell=(.50*slow.r+.31*fine.r+.19*slow.g);
   vec3 base=bed*(.66+.53*swell+.16*fine.g);
   float edge=1.-smoothstep(.0,.082,abs(bank));
   float breakwater=edge*smoothstep(.16,.78,glint.g+fine.r*.24);
   float thread=(1.-smoothstep(.0,.117,abs(slow.g-.54)))*smoothstep(.38,.88,fine.r);
   float seams=pow(smoothstep(.43,.99,fine.g),3.)*smoothstep(.3,.83,slow.r);
   float lace=pow(smoothstep(.50,1.,glint.g),5.)*smoothstep(.42,.88,glint.r);
   float crest=pow(.5+.5*cos(22.*drift+5.*slow.r+1.2*glint.r),4.)*smoothstep(.40,.91,fine.g);
   float bubble=foam*(.15+smoothstep(.19,.91,glint.g)*.52);
   float slip=texture2D(eddies,vec2(path*1.35+.045*slow.r,drift*.42+.028*fine.g)).b;
   float lines=thread*.104+seams*.15+crest*.195+lace*.18+.12*pow(slip,6.)*(.25+foam+slow.g);
   float rim=(1.-smoothstep(.001,.012,abs(bank-.008-.009*glint.r)))*.42;
   float fringe=sin(57.*bank-7.*now+4.*slow.r);
   float shine=lines+breakwater*.36+bubble*(.69+.18*fringe+.24*fine.g)+rim*.73;
   #ifdef ICE
    base=mix(base,vec3(.018,.155,.196),.24);
    shine*=1.05;
   #endif
   base+=vec3(.026,.060,.056)*(smoothstep(.35,.92,swell)+.11*glint.g);
   base*=1.-.24*smoothstep(.0,.13,.16-abs(bank));
   sparkle=vec3(.70,.954,1.)*shine*.76;
   diffuseColor.rgb*=base;
 #endif
`;
function spoonMotion(s,u,dt){
 const settle=s.settle,slow=settle?.35:1;
 const w=settle?4.05:4.1;
 const x=Math.max(0,u-dt*slow),tail=settle?.20:.29;
 const phi=-1.2+w*(u-x+tail*(1-exp(-x/tail)));
 const rate=exp(-x/tail),power=exp(-x/(settle?.89:.72));
 const after=Math.max(0,u-dt*slow-.09);
 const travel=w*.68*(u-after+.88*(1-exp(-after/.88)));
 const orbit=.142+.038*rate+.013*sin(2*phi+.3);
 const a=.018+cos(phi)*orbit,b=.061+sin(phi)*orbit*.92;
 return {a,b,phi,rate,power,travel};
}
function leafPath(x,z,r,rocks,lane){
 // Lách mép đá theo đường cong liên tục.
 for(const o of rocks){
   const R=o.r*1.03+r,dz=(z-o.z)*1.2;
   if(Math.abs(dz)>2.1*R||Math.abs(o.x-x)>R*1.5)continue;
   const dx=x-o.x,sig=lane<o.x?-1:1;
   const need=R*1.08/(1+(dz/R)**2*.56);
   const delta=need-sig*dx;
   x+=sig*(delta+Math.sqrt(delta*delta+.00034))*.5*(1-step(1.5*R,2.1*R,Math.abs(dz)))*(1-step(R,1.5*R,Math.abs(dx)));
 }
 return x;
}
function init(g,id){
 const mud=id==='L3',ice=id==='L1',r=rnd(921);
 const water=g.children.find(x=>x.geometry?.parameters?.widthSegments===104&&x.geometry.parameters.heightSegments===120);
 if(!water)throw Error('Thiếu bề mặt suối '+id);
 const mat=water.material,old=water.geometry;
 water.castShadow=false;
 water.geometry=new T.PlaneGeometry(old.parameters.width,old.parameters.height,ice?228:154,ice?282:246);
 old.dispose();
 const hydro=field(g,ice),noise=noiseMap();
 const mode=mud?'#define MUD\n':ice?'#define ICE\n':'\n';
 const hyd=new T.Vector4(),scoop=new T.Vector4();
 mat.roughness=mud?.58:.49;
 mat.customProgramCacheKey=()=>'nuoc15-'+id;
 mat.onBeforeCompile=q=>{
   Object.assign(q.uniforms,{hyd:{value:hyd},scoop:{value:scoop},eddies:{value:noise},banks:{value:hydro.map}});
   q.vertexShader=mode+decl+q.vertexShader.replace('#include <begin_vertex>',elevation);
   q.fragmentShader=mode+decl+q.fragmentShader.replace('#include <map_fragment>',surface)
     .replace('#include <normal_fragment_begin>', '#include <normal_fragment_begin>\nnormal=normalize(mix(normal,normalize(cross(dFdx(vViewPosition),dFdy(vViewPosition))),.32));')
     .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance+=sparkle;');
 };
 mat.addEventListener('dispose',()=>{noise.dispose();hydro.map.dispose()});
 mat.needsUpdate=true;
 const leaves=[];
 for(const a of g.children){
   if(a.geometry?.type==='TorusGeometry')a.visible=false;
   if(a.geometry?.type==='SphereGeometry'&&a.scale.x===.044&&a.scale.z===.014){
     const i=leaves.length,seed=r(),scale=(ice?.75:.65)+.42*r();
     a.scale.multiplyScalar(scale);
     leaves.push({a,dim:a.scale.clone(),i,base:(seed-.5)*(ice?1.65:.742),z:r(),speed:.79+r()*.35,spin:r()*TAU,rad:.304+(i%5)*.052+r()*.017});
   }
 }
 if(mud){
   // Đưa phần cuối cán ra ngoài khung trong cả góc thấp và góc từ trên xuống.
   const spoon=g.userData.spoon,handle=spoon.children.find(o=>o.geometry.type==='TubeGeometry');
   handle.geometry.dispose();
   const path=[[.008,.045,-.001],[.095,.055,-.042],[.481,.154,-.438],[1.068,.304,-1.041],[1.71,.468,-1.7]];
   handle.geometry=new T.TubeGeometry(new T.CatmullRomCurve3(path.map(a=>new T.Vector3(...a))),76,.017,12);
 }
 const count=mud?105:ice?225:135;
 const bubbles=new T.InstancedMesh(new T.SphereGeometry(1,7,4),new T.MeshBasicMaterial({
   color:mud?0xffdb98:0xe1ffff,transparent:true,opacity:mud?.57:.65,depthWrite:false}),count);
 bubbles.frustumCulled=false;
 bubbles.instanceMatrix.setUsage(T.DynamicDrawUsage);g.add(bubbles);
 const motes=Array.from({length:count},(_,i)=>({base:(r()-.5)*(ice?2.3:1.19),r:r(),z:r(),j:i%4,sz:.0017+r()**2*.0057,p:r()*TAU}));
 const obj=new T.Object3D();
 function bob(x,z,t){
   return .0044*sin(20*(z-t)+3.4*sin(7*(x+.03*sin(4.7*z-t*2))))+.0033*sin(10*x-36*(z-t)+1.4*sin(14*x))+.0018*sin(32*x+22*z-9*t)
 }
 function floatX(x,z,spin,pad){
    const bank=ice?-.06-.63*exp(-((z+.06)**2)/.227)+.17*exp(-((z-1.17)**2)/.11):-.055*exp(-((z-.15)**2)/.127);
    return leafPath(x+bank+.043*sin(z*3.6+spin),z,pad,hydro.rocks,ice&&x<.39?Math.min(-.12,x):x)
 }
 return function animate(s,u){
   const dt=(s.b-s.a)/30,spoon=g.userData.spoon;
   const {a,b,phi,rate,power,travel}=spoonMotion(s,u,dt);
   const speed=ice?.5:.36;
   const time=u,current=speed*u;
   hyd.set(mud?travel:current,time,power,speed);scoop.set(a,b,phi,rate);
   if(mud){
     spoon.position.set(a,-.009+.003*cos(phi*2)*rate,b);
     spoon.rotation.y=Math.atan2(b+.47,.58-a)-.735;
     spoon.rotation.x=.036*cos(phi)*rate;
     spoon.rotation.z=-.025*sin(phi)*rate;
   }
   const span=ice?5.55:3.92;
   for(const {a:leaf,dim,i,base,z:seed,spin,speed:k,rad} of leaves){
     let x,z,angle,h;
     if(mud){
       const orbit=spin+travel/(1+rad*rad*7.7)+.057*sin(2.16*u+i);
       const R=rad+.013*sin(orbit*3.5)*power;
       x=.018+R*cos(orbit);z=.061+R*sin(orbit);
       if(i<10){
         const flowX=leafPath(x,z,.032,hydro.rocks,x);
         x+=(flowX-x)*step(.18,.33,Math.abs(x));
       }
       if(i>=10){
         const arc=seed*TAU+.17*travel;
         x=.34*cos(arc);z=(i%2?1:-1)*(.795+.164*sin(arc))+ .024*cos(5*arc);
       }
       angle=-orbit+PI*.5+.32*sin(orbit*2);h=.010+.004*power*sin(3*orbit+time);
     }else{
       z=((seed*span+current*k)%span)-(ice?3.48:1.88);
       leaf.scale.copy(dim).multiplyScalar(ice?step(-3.48,-2.92,z):step(-1.88,-1.39,z));
       x=floatX(base,z,spin,.053);
       const dx=floatX(base,z+.035,spin,.053)-floatX(base,z-.035,spin,.053);
       angle=-Math.atan2(.07,dx)+.6*sin(time*2.31+spin);
       h=.007+bob(x,z,current);
     }
     leaf.position.set(x,h,z);leaf.rotation.set(.05*sin(5*time+spin),angle,.10*cos(4*time+spin));
   }
   for(let i=0;i<count;i++){
      const v=motes[i];let x,z,y,sz=v.sz,rot=0;
      if(mud){
        const loc=(v.z+u*.74)%1;
        const theta=phi-loc*2.55;
        const radius=.144+.064*v.r+.069*loc;
        x=.018+radius*cos(theta);z=.061+radius*.92*sin(theta);
        y=.007+.004*sin(theta*4);
        sz*=sin(PI*loc)*power;
        if(i>59){
           const R=.22+.24*v.r,arc=v.p+travel/(1+R*R*6);
           x=.018+R*cos(arc);z=.061+R*sin(arc);y=.0065;
           sz*=.67*power;rot=-arc;
        }
      }else{
        z=((v.z*span+current*(.90+v.r*.23))%span)-(ice?3.48:1.88);
        x=floatX(v.base,z,v.p,.009);
        y=.0046+bob(x,z,current);
        sz*=(.71+.29*sin(v.p+time*4))*step(-1.88,-1.45,z);
      }
      obj.rotation.y=rot;obj.position.set(x,y,z);obj.scale.set(sz,.52*sz,sz*(mud?1.3:2.45));
      obj.updateMatrix();bubbles.setMatrixAt(i,obj.matrix);
   }
   bubbles.instanceMatrix.needsUpdate=true;
 }
}

// Local x,z coordinates. The plane and all shoreline geometry share the same transform.
export function createRiver(kind){
 const mud=kind==='stir'||kind==='settle',ice=kind==='ice';
 const g=new T.Group(),r=rnd(71);
 const mesh=(parent,geo,color,x,y,z)=>{
   const m=new T.Mesh(geo,new T.MeshStandardMaterial({color,roughness:.61}));
   parent.add(m);m.position.set(x,y,z);m.receiveShadow=true;return m;
 };
 const n=512,pixels=new Uint8Array(n*n*4);
 for(let i=0;i<n*n;i++){
   const x=i%n,y=Math.floor(i/n),tone=.91+.08*r()+.086*sin(x*.027+sin(y*.035))+.04*cos(y*.043+x*.018);
   const color=mud?[151,88,53]:ice?[88,151,171]:[51,139,136];
   for(let k=0;k<3;k++)pixels[4*i+k]=color[k]*tone;
   pixels[4*i+3]=255;
 }
 const surface=mesh(g,new T.PlaneGeometry(ice?4.6:2.9,ice?7:4.9,104,120),0xffffff,0,0,0);
 surface.rotation.x=-PI/2;
 surface.material.map=texture(pixels,n,n);surface.material.map.colorSpace=T.SRGBColorSpace;
 for(let j=0;j<34;j++){
   const radius=.12+.14*r(),x=(j%2?-1:1)*((ice?1.12:.60)+.17*r()),z=(r()-.5)*(ice?6.5:4.7);
   const geo=new T.DodecahedronGeometry(radius,1).scale(1,.64,.82);
   const stone=mesh(g,geo,[0x60564b,0x5e646a,0x797163][j%3],x,-.03,z);
   stone.rotation.y=2*PI*r();
   if(ice)mesh(g,new T.SphereGeometry(radius*.71,14,7).scale(1,.22,.84),0xe9f3f4,x,radius*.48,z);
 }
 for(let i=0;i<16;i++){
   const leaf=mesh(g,new T.SphereGeometry(1,12,7),[0xffb02e,0xe35a21,0xeaa142][i%3],0,.015,0);
   leaf.scale.set(.044,.006,.014);
 }
 if(mud){
   const spoon=g.userData.spoon=new T.Group();g.add(spoon);
   const bowl=mesh(spoon,new T.SphereGeometry(1,28,14),0xac6640,0,.024,0);
   bowl.scale.set(.102,.027,.133);
   const curve=new T.LineCurve3(new T.Vector3(),new T.Vector3(1,.1,-1));
   const arm=mesh(spoon,new T.TubeGeometry(curve,2,.017,10),0xa96540,0,0,0);
   for(const m of [arm,bowl]){m.material.roughness=.23;m.material.metalness=.52}
 }
 const animate=init(g,mud?'L3':ice?'L1':'L4');
 g.userData.play=(s,u,rate=1)=>animate({a:0,b:(s.b-s.a)*rate,settle:kind==='settle'},u*rate);
 return g;
}
