// Bộ hình ảnh V14: bóng theo máy, nắng qua cửa, đèn, sàn, phản chiếu, tiền cảnh, màu, cảnh sống, vật chính.
// Chỉ tập có dòng dep14(api) trong video.html mới dùng. Lõi V9–V14 giữ nguyên.
// Trình tự: dep14(api) trước build · api.dep14.gan() sau mount11 · truot14(api) sau cùng.
import * as T from 'three';
import {shotAt,cameraAt} from '../nhip-v9.js';

const {PI,sin,cos,min,max,abs,hypot}=Math;
const clamp=(x,a=0,b=1)=>min(b,max(a,x)),lerp=(a,b,k)=>a+(b-a)*k;
const rnd=seed=>()=>{seed|=0;seed=seed+0x6D2B79F5|0;let t=Math.imul(seed^seed>>>15,1|seed);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296};

// lift, gain, sat (tối/giữa/sáng), viền tối. mat = độ ấm của mặt.
export const MAU={
  'tuoi':  {lift:[.004,.007,.010],gain:[1.045,1.035,1.010],sat:[1.02,1.13,1.05],vig:.13,mat:[1.09,1.035,.94]},
  'am':    {lift:[.010,.008,.012],gain:[1.080,1.030,.960],sat:[1.00,1.12,1.04],vig:.20,mat:[1.09,1.025,.91]},
  'xanh':  {lift:[.003,.010,.018],gain:[.995,1.035,1.055],sat:[1.02,1.12,1.02],vig:.15,mat:[1.09,1.035,.955]},
  'chieu': {lift:[.012,.006,.020],gain:[1.100,1.010,.930],sat:[1.02,1.14,1.06],vig:.22,mat:[1.09,1.010,.89]},
  'dem':   {lift:[.008,.014,.036],gain:[1.050,1.030,1.040],sat:[1.02,1.14,1.08],vig:.24,mat:[1.09,1.020,.930]}
};
const KEYS=['mau','nen','nang','vien','mat','huong'];

// Gọi trong lap-v9 khi video.html có dep14(api).
export function check14Dep(p,sha){
  const shared=p.dep14||{};let flat=0,seen=0;
  for(const s of p.shots){
    const d=s.dep={...shared,...s.dep},bad=Object.keys(d).filter(k=>!KEYS.includes(k));
    if(bad.length)throw Error(s.id+' · dep không có '+bad.join(', '));
    if(d.mau&&!MAU[d.mau])throw Error(s.id+' · không có bảng màu '+d.mau+'. Có: '+Object.keys(MAU).join(', '));
    for(const k of ['nen','nang','vien','mat'])if(d[k]!=null&&!(d[k]>=0&&d[k]<=3))throw Error(s.id+' · dep.'+k+' phải từ 0 đến 3');
    if(d.huong&&!(d.huong.length===3&&d.huong.every(Number.isFinite)&&d.huong[1]>=.6))throw Error(s.id+' · dep.huong là [x,y,z] chỗ mặt trời, y từ 0,6');
    (s.inputs11??={})['../../dong-co/mrdee/dep14.js']=sha;
    if(s.truot)continue;
    const c=s.camera,yaw=(e,l)=>abs(Math.atan2(e[0]-l[0],hypot(e[2]-l[2],1e-6)))*180/PI;
    seen++;if(max(yaw(c.eye,c.look),yaw(c.endEye||c.eye,c.endLook||c.look))<8)flat++;
  }
  if(seen>3&&flat/seen>.6)p.warnings.push(`Góc máy · ${flat}/${seen} cảnh nhìn thẳng mặt dưới 8 độ. Xoay chéo bớt để thấy chiều sâu`);
}

export function dep14(api){
  const {scene,rig,renderer,camera}=api,plan=api.plan,tick=[],late=[],mirrors=[],curtains=[],shared={},shotAtTime=t=>shotAt(plan,clamp(Math.floor(t*30+1e-6),0,plan.frames-1));
  const time={value:0},mirrorMap={value:null},mirrorMatrix={value:new T.Matrix4()};
  const V=(...a)=>new T.Vector3(...a),aniso=min(16,renderer.capabilities.getMaxAnisotropy());
  const add=(g,o,p=[0,0,0])=>{g.add(o);o.position.fromArray(p);return o};
  const canvas=(w,h,draw)=>{const c=document.createElement('canvas');c.width=w;c.height=h;draw(c.getContext('2d',{willReadFrequently:true}),w,h);return c};
  const texture=(c,{data=false,repeat}={})=>{const t=new T.CanvasTexture(c);if(!data)t.colorSpace=T.SRGBColorSpace;t.anisotropy=aniso;if(repeat){t.wrapS=t.wrapT=T.RepeatWrapping;t.repeat.set(...repeat)}return t};
  const soft=()=>shared.soft??=texture(canvas(128,128,x=>{const g=x.createRadialGradient(64,64,0,64,64,64);g.addColorStop(0,'#fff');g.addColorStop(.35,'#ffffff70');g.addColorStop(1,'#ffffff00');x.fillStyle=g;x.fillRect(0,0,128,128)}));
  // 0 giữa trưa → 1 đêm. Đọc từ đèn thật nên tự hoà khi máy trượt đổi giờ.
  const dark=()=>clamp((3.35-rig.key.intensity/(shared.nang||1))/2.47);
  const shown=o=>{for(let n=o;n;n=n.parent)if(!n.visible)return false;return true};

  // ---------- 1 và 2. Nắng qua cửa, đèn ----------
  // z là mặt tường. Mọi thứ nằm sau hoặc dính tường thôi đổ bóng, một tấm che có lỗ cửa đổ bóng thay.
  // Tia nắng tắt trước mặt phẳng sauVai để không phủ sương lên mặt nhân vật. Vệt nắng trên sàn vẫn đủ.
  function nang(g,{z=-1.5,cua,tia=.5,bui=40,sauVai=-.3,rong,cao=6}={}){
    if(!cua?.length)throw Error('nang cần ít nhất một cửa {x,y,w,h}');
    const hide=new T.MeshBasicMaterial({colorWrite:false,depthWrite:false,side:T.DoubleSide,shadowSide:T.DoubleSide});
    for(const {x,y,w,h,o=[2,2]} of cua){
      for(let i=1;i<o[0];i++)bar(x-w/2+w*i/o[0],y,.045,h);
      for(let j=1;j<o[1];j++)bar(x,y-h/2+h*j/o[1],w,.045);
      function bar(X,Y,a,b){const m=add(g,new T.Mesh(new T.BoxGeometry(a,b,.03),hide),[X,Y,z]);m.castShadow=true;m.userData.dep14=true}
      if(tia>0)beam(g,x,y,w,h,z,tia,bui,sauVai);
    }
    curtains.push({g,z,cua,rong,cao,hide,done:false});
  }
  // Tấm mềm luôn quay về máy. Dùng Mesh thay Sprite vì lượt tính bóng tiếp xúc của lõi chỉ bỏ qua Mesh trong suốt.
  const plane1=new T.PlaneGeometry(1,1),tamQ=new T.Quaternion();
  function tamMem(material){const m=new T.Mesh(plane1,material);m.userData.dep14=true;late.push(()=>{if(m.parent){m.parent.updateWorldMatrix(true,false);m.quaternion.copy(m.parent.getWorldQuaternion(tamQ).invert()).multiply(camera.quaternion)}});return m}
  // Tấm che chỉ rộng bằng bức tường có cửa, để không làm tối góc bên cạnh trong khu chung.
  function fitWall(c){
    c.done=true;c.g.updateWorldMatrix(true,true);const inv=c.g.matrixWorld.clone().invert(),list=[];
    c.g.traverse(o=>{if(!o.isMesh||o.userData.dep14||!o.castShadow||o.isInstancedMesh)return;const b=new T.Box3().setFromObject(o).applyMatrix4(inv);if(!b.isEmpty()&&b.max.z<c.z+.22)list.push([o,b])});
    let lo=min(...c.cua.map(q=>q.x-q.w/2)),hi=max(...c.cua.map(q=>q.x+q.w/2));const wl=lo,wh=hi;
    if(c.rong){const m=(lo+hi)/2;lo=m-c.rong/2;hi=m+c.rong/2}
    else{for(const [,b] of list)if(b.min.z>c.z-.7&&b.max.x>wl&&b.min.x<wh&&b.max.y-b.min.y>1){lo=min(lo,b.min.x);hi=max(hi,b.max.x)}lo=min(lo,wl-.4);hi=max(hi,wh+.4)}
    for(const [o,b] of list)if(b.max.x>lo-.05&&b.min.x<hi+.05)o.castShadow=false;
    const shape=new T.Shape([[lo,-1],[hi,-1],[hi,c.cao],[lo,c.cao]].map(p=>new T.Vector2(...p)));
    for(const {x,y,w,h} of c.cua)shape.holes.push(new T.Path([[x-w/2,y-h/2],[x-w/2,y+h/2],[x+w/2,y+h/2],[x+w/2,y-h/2]].map(p=>new T.Vector2(...p))));
    const m=add(c.g,new T.Mesh(new T.ShapeGeometry(shape),c.hide),[0,0,c.z]);m.castShadow=true;m.userData.dep14=true;c.range=[lo,hi];
  }
  function beam(g,x,y,w,h,z,power,count,stop){
    const N=28,pos=[],uv=[],slice=[],index=[];
    for(let i=0;i<N;i++){
      for(const [a,b] of [[0,0],[1,0],[1,1],[0,1]]){pos.push((a-.5)*w,(b-.5)*h,0);uv.push(a,b);slice.push((i+.5)/N)}
      index.push(...[0,1,2,0,2,3].map(n=>n+i*4));
    }
    const geo=new T.BufferGeometry();
    geo.setAttribute('position',new T.Float32BufferAttribute(pos,3));geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));geo.setAttribute('slice',new T.Float32BufferAttribute(slice,1));geo.setIndex(index);
    const u={ray:{value:V()},tone:{value:new T.Color()},k:{value:0},reach:{value:stop-z-.03},time};
    const common={uniforms:u,transparent:true,depthWrite:false,blending:T.AdditiveBlending,side:T.DoubleSide,fog:false};
    const mesh=add(g,new T.Mesh(geo,new T.ShaderMaterial({...common,
      vertexShader:'attribute float slice;uniform vec3 ray;varying vec2 v;varying float s,q;void main(){v=uv;s=slice;q=ray.z*slice;gl_Position=projectionMatrix*modelViewMatrix*vec4(position+ray*slice,1.);}',
      fragmentShader:`uniform vec3 tone;uniform float k,time,reach;varying vec2 v;varying float s,q;
        void main(){vec2 e=smoothstep(vec2(0.),vec2(.16),v)*smoothstep(vec2(0.),vec2(.16),1.-v);
        float dust=.84+.16*sin(v.x*9.+s*5.+time*.23)*sin(v.y*7.-time*.17);
        gl_FragColor=vec4(tone*k*e.x*e.y*dust*pow(1.-s,1.25)*smoothstep(0.,.05,s)*(1.-smoothstep(reach-.5,reach,q))/${N}.,1.);}`})),[x,y,z+.03]);
    mesh.frustumCulled=false;mesh.renderOrder=20;mesh.userData.skipAO=true;
    let motes;
    if(count){
      const r=rnd(Math.round(x*97+y*31+7)),p=[],q=[];
      for(let i=0;i<count;i++){p.push(r()-.5,r()-.5,r());q.push(r())}
      const pg=new T.BufferGeometry();pg.setAttribute('position',new T.Float32BufferAttribute(p,3));pg.setAttribute('seed',new T.Float32BufferAttribute(q,1));
      motes=add(g,new T.Points(pg,new T.ShaderMaterial({...common,uniforms:{...u,box:{value:new T.Vector2(w,h)},px:{value:1}},
        vertexShader:`attribute float seed;uniform vec3 ray;uniform vec2 box;uniform float time,px;varying float a;
          void main(){float s=fract(position.z+time*.012*(.5+seed));vec3 p=vec3(position.xy*box*.86,0.)+ray*s;
          p+=vec3(sin(time*.31+seed*40.),sin(time*.23+seed*70.),cos(time*.27+seed*50.))*.05;
          a=(.45+.55*sin(time*(.7+seed)+seed*90.))*sin(3.1416*s);vec4 m=modelViewMatrix*vec4(p,1.);
          gl_Position=projectionMatrix*m;gl_PointSize=px*(.006+.007*seed)/max(.3,-m.z);}`,
        fragmentShader:'uniform vec3 tone;uniform float k;varying float a;void main(){float r=length(gl_PointCoord-.5)*2.;gl_FragColor=vec4(tone*min(1.,k*2.4)*max(0.,a)*(1.-smoothstep(.1,1.,r)),1.);}'})),[x,y,z+.03]);
      motes.frustumCulled=false;motes.renderOrder=21;
    }
    late.push(sun=>{
      if(!shown(g))return;
      const top=y+h/2,len=min(6.5,(top+.1)/max(.12,sun.y));
      u.ray.value.copy(sun).multiplyScalar(-len);
      u.tone.value.copy(rig.key.color);u.k.value=power*3.6*rig.key.intensity/3.35;
      if(motes)motes.material.uniforms.px.value=renderer.domElement.height*camera.projectionMatrix.elements[5]*.5;
    });
  }
  // Quầng đèn ấm. ngay/dem là phần công suất dùng ban ngày và ban đêm.
  function den(g,pos,{color='#ffb765',power=2.6,tam=3.6,ngay=.35,dem=1,quang=.9}={}){
    const l=add(g,new T.PointLight(color,0,tam,2),pos);l.userData.dep14=true;
    const halo=quang?add(l,tamMem(new T.MeshBasicMaterial({map:soft(),color,transparent:true,depthWrite:false,blending:T.AdditiveBlending,fog:false}))):null;
    if(halo){halo.scale.setScalar(quang);halo.renderOrder=19;halo.userData.skipAO=true}
    late.push(()=>{const k=lerp(ngay,dem,dark());l.intensity=power*k;if(halo)halo.material.opacity=.42*k});
    return l;
  }

  // ---------- 3. Mặt sàn ----------
  // h trả về chiều cao để tạo vân nổi. Mỗi tấm vẽ một ô lặp có cạnh S mét.
  const SAN={
    'gach-bong':{S:.88,uot:.28,rough:.42,bump:1.2,c:['#efe3c8','#2f6f73','#c65b3c','#e2a94a'],draw(x,H,n,c){
      const q=n/4;x.fillStyle=c[0];x.fillRect(0,0,n,n);
      for(let i=0;i<4;i++)for(let j=0;j<4;j++){x.save();x.translate((i+.5)*q,(j+.5)*q);
        x.fillStyle=c[1];for(let k=0;k<4;k++){x.rotate(PI/2);x.beginPath();x.moveTo(-q/2,-q/2);x.lineTo(-q*.08,-q/2);x.quadraticCurveTo(-q*.16,-q*.16,-q/2,-q*.08);x.fill()}
        x.rotate(PI/4);x.fillStyle=c[2];for(let k=0;k<4;k++){x.rotate(PI/2);x.beginPath();x.ellipse(0,-q*.23,q*.075,q*.15,0,0,7);x.fill()}
        x.fillStyle=c[3];x.beginPath();x.arc(0,0,q*.085,0,7);x.fill();x.lineWidth=q*.022;x.strokeStyle=c[1];x.beginPath();x.arc(0,0,q*.42,0,7);x.stroke();x.restore()}
      H.lineWidth=n*.004;H.strokeStyle='#555';x.lineWidth=n*.003;x.strokeStyle='#6b5a4a';for(let i=0;i<=4;i++)for(const a of [x,H]){a.beginPath();a.moveTo(i*q,0);a.lineTo(i*q,n);a.moveTo(0,i*q);a.lineTo(n,i*q);a.stroke()}}},
    'xuong-ca':{S:1.28,uot:.16,rough:.5,bump:1,c:['#c98f57','#b67a45','#d6a26b','#a96f3f'],draw(x,H,n,c,r){
      // Ván 1×4 ô xếp vuông góc, lặp kín trên lưới 8×8.
      const q=n/8;for(let y=-1;y<9;y++)for(let k=-2;k<3;k++){
        plank((y+k*8)*q,y*q,4*q,q,false);plank((y+k*8+4)*q,(y-3)*q,q,4*q,true);
      }
      function plank(X,Y,w,h,up){for(const oy of [0,n]){const s=rnd(((Math.round(X/q)%8+8)%8)*41+((Math.round(Y/q)%8+8)%8)*7+(up?500:0)+3);
        x.save();H.save();for(const a of [x,H]){a.beginPath();a.rect(X,Y+oy,w,h);a.clip()}
        x.fillStyle=c[Math.floor(s()*4)];x.fillRect(X,Y+oy,w,h);const L=up?h:w,D=up?w:h;
        for(let i=0;i<13;i++){const d=s()*D,b=(s()-.5)*D*.14;x.strokeStyle=s()<.6?'#5b301820':'#ffe2b024';x.lineWidth=1+s()*3;x.beginPath();
          if(up){x.moveTo(X+d,Y+oy);x.quadraticCurveTo(X+d+b,Y+oy+L/2,X+d,Y+oy+L)}else{x.moveTo(X,Y+oy+d);x.quadraticCurveTo(X+L/2,Y+oy+d+b,X+L,Y+oy+d)}x.stroke()}
        for(const [a,col,lw] of [[x,'#4a2a18',n*.0045],[H,'#444',n*.007]]){a.strokeStyle=col;a.lineWidth=lw;a.strokeRect(X,Y+oy,w,h)}x.restore();H.restore()}}}},
    'da-am':{S:2.2,uot:.2,rough:.74,bump:2.4,c:['#7f8a86','#93968a','#6f7d80','#a29d8d'],draw(x,H,n,c,r){
      x.fillStyle='#4a504b';x.fillRect(0,0,n,n);H.fillStyle='#383838';H.fillRect(0,0,n,n);
      const rows=[.2,.17,.23,.19,.21];let y=0;rows.forEach((h,i)=>{let X=r()*.2,start=X;const widths=[];let sum=0;while(sum<.99){const w=min(1-sum,.19+r()*.17);if(1-sum-w<.12){widths.push(1-sum);sum=1}else{widths.push(w);sum+=w}}
        for(const w of widths){const col=c[Math.floor(r()*4)],g=n*.011,R=n*.022,lv=150+Math.floor(r()*60);
          for(const o of [0,-1])for(const [a,f] of [[x,col],[H,`rgb(${lv},${lv},${lv})`]]){a.fillStyle=f;a.beginPath();a.roundRect((X+o)*n+g,y*n+g,w*n-2*g,h*n-2*g,R);a.fill()}
          X+=w}y+=h});speck(x,H,n,r,1500)}},
    // Đá tự nhiên nằm trong đất nện, rêu ở kẽ. Lì hoàn toàn, dùng cho chòi, sân chùa, đường làng.
    'da-dat':{S:3.2,uot:0,rough:.97,bump:2.2,c:['#aba58f','#9b9783','#bbb397','#8d8a7a'],draw(x,H,n,c,r){
      const G=6,q=n/G,cell=[],hex=s=>[1,3,5].map(i=>parseInt(s.slice(i,i+2),16)),tone=c.map(hex);
      for(let i=0;i<G*G;i++)cell.push([.5+(r()-.5)*.62,.5+(r()-.5)*.62,r()<.74?1:0,tone[Math.floor(r()*4)],.86+r()*.22]);
      const grid=[8,23,61,150].map(m=>({m,v:Float32Array.from({length:m*m},r)})),noise=(g,u,v)=>{const {m,v:a}=grid[g],X=u*m,Y=v*m,i=Math.floor(X),j=Math.floor(Y),s=k=>k*k*(3-2*k),f=s(X-i),h=s(Y-j),p=(I,J)=>a[(J%m)*m+I%m];return lerp(lerp(p(i,j),p(i+1,j),f),lerp(p(i,j+1),p(i+1,j+1),f),h)};
      const A=x.createImageData(n,n),B=H.createImageData(n,n);
      for(let y=0,k=0;y<n;y++)for(let X=0;X<n;X++,k+=4){
        const u=X/n,v=y/n,n0=noise(0,u,v),n1=noise(1,u,v),n2=noise(2,u,v),n3=noise(3,u,v),px=X/q+(n1-.5)*.2,py=y/q+(n2-.5)*.07+(n1-.5)*.14;
        let a=9,b=9,who;const ci=Math.floor(px),cj=Math.floor(py);
        for(let j=-1;j<2;j++)for(let i=-1;i<2;i++){const id=((cj+j+G)%G)*G+(ci+i+G)%G,e=cell[id],d=hypot(ci+i+e[0]-px,cj+j+e[1]-py);if(d<a){b=a;a=d;who=e}else if(d<b)b=d}
        const stone=who[2]*clamp((b-a-.12)/.07),dome=clamp((b-a)*1.5),moss=clamp((n0*.75+n2*.45-.6)*3.4)*(1-stone*.82);
        const soil=.84+.24*n2+.12*n3,st=who[4]*(.8+.16*dome+.14*n2+.12*n3);
        const col=[0,1,2].map(i=>lerp([138,117,86][i]*soil,who[3][i]*st,stone)),gr=[112,132,68];
        for(let i=0;i<3;i++)A.data[k+i]=lerp(col[i],gr[i]*(.78+.4*n3),moss*.8);
        const h=lerp(96+26*n2+18*n3+moss*20,150+70*dome+16*n2+12*n3,stone);B.data[k]=B.data[k+1]=B.data[k+2]=h;A.data[k+3]=B.data[k+3]=255;
      }x.putImageData(A,0,0);H.putImageData(B,0,0)}},
    'gach-tau':{S:1.6,uot:.2,rough:.66,bump:1.8,c:['#c9734b','#b8623f','#d58458','#a95639'],draw(x,H,n,c,r){
      const q=n/4;x.fillStyle='#8a6a55';x.fillRect(0,0,n,n);H.fillStyle='#4a4a4a';H.fillRect(0,0,n,n);
      for(let i=0;i<4;i++)for(let j=0;j<4;j++){const g=q*.022,lv=165+Math.floor(r()*40);x.fillStyle=c[Math.floor(r()*4)];H.fillStyle=`rgb(${lv},${lv},${lv})`;for(const a of [x,H]){a.beginPath();a.roundRect(i*q+g,j*q+g,q-2*g,q-2*g,q*.035);a.fill()}
        const m=x.createRadialGradient((i+.5)*q,(j+.5)*q,q*.1,(i+.5)*q,(j+.5)*q,q*.7);m.addColorStop(0,'#ffd9a81c');m.addColorStop(1,'#4d1f1030');x.fillStyle=m;x.fillRect(i*q+g,j*q+g,q-2*g,q-2*g)}speck(x,H,n,r,900)}},
    'via-he':{S:1.6,uot:.3,rough:.6,bump:1.9,c:['#d8a48a','#c98f78','#e3b79c','#b9bdb2'],draw(x,H,n,c,r){
      const a=n/8,b=n/16;x.fillStyle='#8d7a6e';x.fillRect(0,0,n,n);H.fillStyle='#444';H.fillRect(0,0,n,n);
      for(let j=0;j<16;j++)for(let i=-1;i<9;i++){const X=i*a+(j%2)*a/2,s=rnd(((i+(i<0?8:0))%8)*31+j*77+5),g=n*.0025,lv=150+Math.floor(s()*70);x.fillStyle=j%8===7?c[3]:c[Math.floor(s()*3)];H.fillStyle=`rgb(${lv},${lv},${lv})`;for(const k of [x,H]){k.beginPath();k.roundRect(X+g,j*b+g,a-2*g,b-2*g,n*.004);k.fill()}}speck(x,H,n,r,700)}},
    'go-sang':{S:2,uot:.14,rough:.52,bump:.9,c:['#cf9f68','#c39059','#dab07c','#b98450'],draw(x,H,n,c,r){
      const b=n/8;for(let j=0;j<8;j++){const o=r();for(let i=-1;i<2;i++){const X=(o+i)*n,s=rnd(j*13+9);x.fillStyle=c[Math.floor(s()*4)];x.fillRect(X,j*b,n,b);for(let k=0;k<9;k++){x.strokeStyle=s()<.6?'#7a4b2622':'#fff0cc2c';x.lineWidth=1+s()*3;const y=(j+s())*b;x.beginPath();x.moveTo(X,y);x.bezierCurveTo(X+n*.3,y+(s()-.5)*b*.35,X+n*.7,y+(s()-.5)*b*.35,X+n,y);x.stroke()}
        for(const [a,col,w] of [[x,'#7c5030',n*.003],[H,'#444',n*.005]]){a.strokeStyle=col;a.lineWidth=w;a.strokeRect(X,j*b,n,b)}}}}},
    'co':{S:3,uot:0,rough:.95,bump:1.4,c:['#79ad4b','#6a9f45','#8cbd58','#5b8f41'],draw(x,H,n,c,r){
      x.fillStyle=c[0];x.fillRect(0,0,n,n);for(let i=0;i<5200;i++){const X=r()*n,Y=r()*n,l=8+r()*20,a=r()*.8-.4,lv=90+Math.floor(r()*150);for(const ox of [0,n,-n]){for(const [k,s] of [[x,c[Math.floor(r()*4)]],[H,`rgb(${lv},${lv},${lv})`]]){k.strokeStyle=s;k.lineWidth=2.5;k.beginPath();k.moveTo(X+ox,Y);k.lineTo(X+ox+sin(a)*l,Y-cos(a)*l);k.stroke()}if(X>24&&X<n-24)break}}}}
  };
  function speck(x,H,n,r,count){for(let i=0;i<count;i++){const X=r()*n,Y=r()*n,s=1+r()*3,d=r()<.5;x.fillStyle=d?'#2c211c20':'#fff4e028';x.fillRect(X,Y,s,s);H.fillStyle=d?'#00000030':'#ffffff26';H.fillRect(X,Y,s,s)}}
  function maps(kind,colors){
    const key='san'+kind+(colors||'');if(shared[key])return shared[key];
    const spec=SAN[kind],n=1024,hc=canvas(n,n,(h)=>{h.fillStyle='#b4b4b4';h.fillRect(0,0,n,n)}),h=hc.getContext('2d',{willReadFrequently:true});
    const col=canvas(n,n,x=>spec.draw(x,h,n,colors||spec.c,rnd(17)));
    const src=h.getImageData(0,0,n,n).data,at=(x,y)=>src[(((y+n)%n)*n+(x+n)%n)*4];
    const make=fn=>canvas(n,n,x=>{const im=x.createImageData(n,n);for(let y=0,i=0;y<n;y++)for(let X=0;X<n;X++,i+=4){fn(im.data,i,X,y);im.data[i+3]=255}x.putImageData(im,0,0)});
    const nor=make((d,i,x,y)=>{const a=(at(x-1,y)-at(x+1,y))/38,b=(at(x,y+1)-at(x,y-1))/38,l=hypot(a,b,1);d[i]=(a/l*.5+.5)*255;d[i+1]=(b/l*.5+.5)*255;d[i+2]=(1/l*.5+.5)*255});
    // Vũng ẩm mềm, lặp kín theo ô.
    const wet=(x,y)=>{const a=x/n*2*PI,b=y/n*2*PI;return .5+.25*sin(a+1.3*sin(b))+.25*sin(2*b+1.7*sin(a+1))};
    const rgh=make((d,i,x,y)=>{const g=src[(y*n+x)*4]/255,v=clamp(1.08-.42*wet(x,y)+.25*(.7-g),.35,1)*255;d[i]=d[i+1]=d[i+2]=v});
    return shared[key]={col,nor,rgh,spec};
  }
  function chatSan(kind,{w=6,d=6,mau,uot,roughness}={}){
    if(!SAN[kind])throw Error('Không có sàn '+kind+'. Có: '+Object.keys(SAN).join(', '));
    const {col,nor,rgh,spec}=maps(kind,mau),repeat=[w/spec.S,d/spec.S],wet=uot??spec.uot;
    const m=new T.MeshStandardMaterial({map:texture(col,{repeat}),normalMap:texture(nor,{data:true,repeat}),roughnessMap:texture(rgh,{data:true,repeat}),
      normalScale:new T.Vector2(spec.bump*.5,spec.bump*.5),roughness:roughness??spec.rough,envMapIntensity:.55});
    if(wet>0)reflect(m,wet);
    return m;
  }
  function san(g,kind,{w=6,d=6,pos=[0,0,0],...o}={}){
    const m=add(g,new T.Mesh(new T.PlaneGeometry(w,d),chatSan(kind,{w,d,...o})),pos);m.rotation.x=-PI/2;m.receiveShadow=true;
    if(m.material.userData.uot)mirrors.push(m);
    if(kind==='co')grass(g,w,d,pos,o.hoa??.5);
    return m;
  }
  // Bụi cỏ rời, không kèm nền. Đặt dọc mép sân, chân cột, chân đá.
  const co=(g,{w=1,d=1,pos=[0,0,0],hoa=0,cao=1}={})=>grass(g,w,d,pos,hoa,cao);
  function grass(g,w,d,[x0,y0,z0],flowers,tall=1){
    const r=rnd(33),count=min(7000,Math.round(w*d*170)),geo=new T.BufferGeometry();
    geo.setAttribute('position',new T.Float32BufferAttribute([-.007,0,0,.007,0,0,.004,.045,.006,-.004,.045,.006,0,.085,.02],3));geo.setIndex([0,1,2,0,2,3,3,2,4]);geo.computeVertexNormals();
    const mat=new T.MeshStandardMaterial({color:'#ffffff',side:T.DoubleSide,roughness:.9});
    mat.onBeforeCompile=s=>{s.uniforms.time=time;s.vertexShader='uniform float time;\n'+s.vertexShader.replace('#include <begin_vertex>','vec3 transformed=position;float gust=sin(time*1.3+instanceMatrix[3].x*1.7+instanceMatrix[3].z*1.1);transformed.x+=gust*position.y*position.y*2.6;')};
    const blades=new T.InstancedMesh(geo,mat,count),q=new T.Object3D(),c=new T.Color(),tones=['#76ab49','#8cbf57','#5f9641','#a5cb66'];
    for(let i=0;i<count;i++){q.position.set(x0+(r()-.5)*w,y0,z0+(r()-.5)*d);q.rotation.set(0,r()*7,0);q.scale.setScalar(.6+r()*.9);q.scale.y*=tall;q.updateMatrix();blades.setMatrixAt(i,q.matrix);blades.setColorAt(i,c.set(tones[Math.floor(r()*4)]))}
    blades.receiveShadow=true;blades.userData.skipAO=true;g.add(blades);
    const n=Math.round(w*d*6*flowers);if(!n)return;
    const petal=new T.InstancedMesh(new T.IcosahedronGeometry(.017,1),new T.MeshStandardMaterial({roughness:.7}),n);
    for(let i=0;i<n;i++){q.position.set(x0+(r()-.5)*w,y0+.05+r()*.035,z0+(r()-.5)*d);q.rotation.set(0,0,0);q.scale.set(1,.6,1).multiplyScalar(.7+r()*.7);q.updateMatrix();petal.setMatrixAt(i,q.matrix);petal.setColorAt(i,c.set(['#fff3d6','#f7b0a3','#ffd25e','#e9716b'][Math.floor(r()*4)]))}
    petal.castShadow=true;g.add(petal);
  }
  // Chiếu cói đan, viền vải.
  function chieu(g,{w=1.9,d=1.3,pos=[0,.012,0],mau='#d2b277',vien='#7d4a35'}={}){
    const c=canvas(1024,Math.round(1024*d/w),(x,W,Hh)=>{x.fillStyle=mau;x.fillRect(0,0,W,Hh);const r=rnd(12);for(let y=0;y<Hh;y+=5)for(let X=0;X<W;X+=16){const o=(y/5)%2*8;x.fillStyle=r()<.5?'#ffedbd2e':'#6b471f2c';x.fillRect(X+o,y,14,4)}for(let X=0;X<W;X+=64){x.fillStyle='#5c3a1c26';x.fillRect(X,0,3,Hh)}x.strokeStyle=vien;x.lineWidth=34;x.strokeRect(17,17,W-34,Hh-34);x.strokeStyle='#e6c88f55';x.lineWidth=3;x.strokeRect(38,38,W-76,Hh-76)});
    const m=add(g,new T.Mesh(new T.PlaneGeometry(w,d),new T.MeshStandardMaterial({map:texture(c),roughness:.96,envMapIntensity:.3})),pos);m.rotation.x=-PI/2;m.receiveShadow=true;return m;
  }
  // Bóng cành lá đổ xuống sân. Lá thật nằm ngoài khung, chỉ để lại bóng, lay theo gió.
  function bongLa(g,{pos=[0,0,.8],vung=[4,3],so=150,cao=3,seed=6,gio=1}={}){
    const s=new T.Shape();s.moveTo(0,0);s.quadraticCurveTo(.034,.1,0,.27);s.quadraticCurveTo(-.034,.1,0,0);
    const m=new T.InstancedMesh(new T.ShapeGeometry(s,5),new T.MeshBasicMaterial({colorWrite:false,depthWrite:false,side:T.DoubleSide,shadowSide:T.DoubleSide}),so),r=rnd(seed),q=new T.Object3D(),list=[];
    for(let b=0;b<so/6;b++){const x=(r()-.5)*vung[0],z=(r()-.5)*vung[1],y=r()*.5,turn=r()*7;for(let i=0;i<6;i++)list.push([x+(r()-.5)*.16,y,z+(r()-.5)*.16,turn+(i-2.5)*.42,.7+r()*.6,r()*7])}
    m.castShadow=true;m.frustumCulled=false;m.userData.dep14=true;m.count=list.length>so?so:list.length;g.add(m);let now=0;tick.push(t=>now=t);
    late.push(sun=>{if(!shown(g))return;const k=cao/max(.15,sun.y);
      for(let i=0;i<m.count;i++){const [x,y,z,a,e,p]=list[i],w=gio*(.045*sin(now*.8+x)+.018*sin(now*1.9+p));q.position.set(pos[0]+x+w+sun.x*k,pos[1]+cao+y,pos[2]+z+w*.6+sun.z*k);q.rotation.set(-PI/2+.25*sin(p),0,a+w*2.2);q.scale.setScalar(e);q.updateMatrix();m.setMatrixAt(i,q.matrix)}m.instanceMatrix.needsUpdate=true});
    return m;
  }
  // Dải sương thấp trôi chậm ở chân núi, sau lưng vai.
  function suong(g,{pos=[0,.7,-1.7],rong=6,cao=.8,manh=.5,so=7,seed=2}={}){
    const r=rnd(seed);for(let i=0;i<so;i++){const m=add(g,tamMem(new T.MeshBasicMaterial({map:soft(),transparent:true,depthWrite:false,fog:false}))),x=(i+.5)/so-.5,p=r()*7,k=.75+r()*.6;m.renderOrder=4;m.userData.skipAO=true;
      tick.push(t=>{m.position.set(pos[0]+x*rong+.22*sin(t*.09+p),pos[1]+.06*sin(t*.13+p),pos[2]-.02*i);m.scale.set(rong/so*3.1*k,cao*k,1)});late.push(()=>{m.material.color.copy(api.dome.dome.material.color).lerp(new T.Color('#fff'),.45);m.material.opacity=manh*(.7+.3*sin(p))*lerp(1,.45,dark())})}
  }
  // Đá tảng phủ rêu. Mỗi phần tử [x, z, cỡ].
  function tang(g,list,{y=0,mau='#8f8a7a',seed=9}={}){
    return list.map(([x,z,k],n)=>{const geo=new T.IcosahedronGeometry(1,4),p=geo.attributes.position,c=[],r=rnd(seed+n*7),f=[r()*6,r()*6,r()*6],base=new T.Color(mau).multiplyScalar(.88+r()*.24),moss=new T.Color('#6f8544'),v=V(),t=new T.Color();
      for(let i=0;i<p.count;i++){v.fromBufferAttribute(p,i).normalize();const b=.8+.16*sin(v.x*2.6+f[0])*cos(v.z*2.9+f[1])+.09*sin(v.y*5+v.x*4+f[2])+.035*sin(v.x*13+v.z*11);const up=clamp((v.y-.28+.22*sin(v.x*6+f[1])*cos(v.z*7))*3);v.multiplyScalar(b*k);p.setXYZ(i,v.x*1.18,v.y*.72,v.z);t.copy(base).lerp(moss,up*.72);c.push(t.r,t.g,t.b)}
      geo.setAttribute('color',new T.Float32BufferAttribute(c,3));geo.computeVertexNormals();
      const m=add(g,new T.Mesh(geo,new T.MeshStandardMaterial({vertexColors:true,roughness:.96,envMapIntensity:.35})),[x,y+k*.3,z]);m.rotation.y=r()*7;m.castShadow=m.receiveShadow=true;return m});
  }
  // Phản chiếu mặt phẳng: vẽ cảnh từ máy đối xứng một lần mỗi khung rồi trộn theo góc nhìn và độ nhẵn.
  function reflect(m,uot,ripple=false){
    m.userData.uot=uot;
    m.onBeforeCompile=s=>{
      Object.assign(s.uniforms,{mirrorMap,mirrorMatrix,time,wet14:{value:uot}});
      s.vertexShader='uniform mat4 mirrorMatrix;varying vec4 mir14;varying vec3 wp14;\n'+s.vertexShader.replace('#include <project_vertex>','#include <project_vertex>\nvec4 w14=modelMatrix*vec4(transformed,1.);wp14=w14.xyz;mir14=mirrorMatrix*w14;');
      s.fragmentShader='uniform sampler2D mirrorMap;uniform float wet14,time;varying vec4 mir14;varying vec3 wp14;\n'+s.fragmentShader
        .replace('#include <opaque_fragment>',`
        {
          vec3 toEye=normalize(cameraPosition-wp14);float f14=.16+.84*pow(1.-clamp(toEye.y,0.,1.),2.6);
          vec2 bend=${ripple?'vec2(sin(wp14.x*9.+time*1.1)+sin(wp14.z*13.-time*.9),cos(wp14.z*11.+time*1.3))*.006':'normal.xy*.012'};
          vec2 m14=mir14.xy/mir14.w+bend;float dull=${ripple?'.12':'clamp(roughnessFactor,0.,1.)'};
          vec3 r14=vec3(0.);for(int i=-2;i<=2;i++)r14+=texture2D(mirrorMap,clamp(m14+vec2(float(i)*.004*dull,float(i)*.011*dull),.001,.999),dull*3.6).rgb*.2;
          float k14=wet14*f14*(1.-.62*dull);
          outgoingLight=mix(outgoingLight,min(r14,vec3(2.4)),clamp(k14,0.,.85));
        }
        #include <opaque_fragment>`);
    };
    m.customProgramCacheKey=()=>'dep14-guong'+(ripple?'-nuoc':'');
    return m;
  }
  function nuoc(g,{w=6,d=6,pos=[0,0,0],color='#3f8d95',uot=.8}={}){
    const m=add(g,new T.Mesh(new T.PlaneGeometry(w,d),reflect(new T.MeshStandardMaterial({color,roughness:.2,envMapIntensity:.8}),uot,true)),pos);
    m.rotation.x=-PI/2;m.receiveShadow=true;mirrors.push(m);return m;
  }
  let mirrorRT;const eye2=new T.PerspectiveCamera(),plane=new T.Plane(),clip=new T.Vector4(),qv=new T.Vector4(),frustum=new T.Frustum(),box=new T.Box3();
  function drawMirror(){
    frustum.setFromProjectionMatrix(new T.Matrix4().multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse));
    const list=mirrors.filter(m=>shown(m)&&frustum.intersectsBox(box.setFromObject(m)));
    if(!list.length)return false;
    mirrorRT??=new T.WebGLRenderTarget(540,960,{type:T.HalfFloatType,generateMipmaps:true,minFilter:T.LinearMipmapLinearFilter});
    const y=V().setFromMatrixPosition(list[0].matrixWorld).y;
    if(camera.position.y<=y+.02)return false;
    eye2.layers.mask=camera.layers.mask;eye2.position.copy(camera.position);eye2.position.y=2*y-camera.position.y;
    const dir=camera.getWorldDirection(V()),up=V(0,1,0).applyQuaternion(camera.quaternion);dir.y*=-1;up.y*=-1;up.negate();
    eye2.up.copy(up);eye2.lookAt(eye2.position.clone().add(dir));eye2.far=camera.far;eye2.updateMatrixWorld();eye2.projectionMatrix.copy(camera.projectionMatrix);
    mirrorMatrix.value.set(.5,0,0,.5,0,.5,0,.5,0,0,.5,.5,0,0,0,1).multiply(eye2.projectionMatrix).multiply(eye2.matrixWorldInverse);
    plane.setFromNormalAndCoplanarPoint(V(0,1,0),V(0,y+.004,0)).applyMatrix4(eye2.matrixWorldInverse);
    clip.set(plane.normal.x,plane.normal.y,plane.normal.z,plane.constant);const e=eye2.projectionMatrix.elements;
    qv.set((Math.sign(clip.x)+e[8])/e[0],(Math.sign(clip.y)+e[9])/e[5],-1,(1+e[10])/e[14]);clip.multiplyScalar(2/clip.dot(qv));
    e[2]=clip.x;e[6]=clip.y;e[10]=clip.z+1;e[14]=clip.w;eye2.projectionMatrixInverse.copy(eye2.projectionMatrix).invert();
    const target=renderer.getRenderTarget();mirrors.forEach(m=>{m.userData.old=m.visible;m.visible=false});mirrorMap.value=null;
    const hook=scene.onAfterRender;scene.onAfterRender=()=>{};
    try{renderer.setRenderTarget(mirrorRT);renderer.clear();renderer.render(scene,eye2)}
    finally{scene.onAfterRender=hook;mirrors.forEach(m=>m.visible=m.userData.old);renderer.setRenderTarget(target);mirrorMap.value=mirrorRT.texture}
    return true;
  }

  // ---------- 4. Chiều sâu ----------
  // Tiền cảnh là tấm đã làm mềm sẵn. Nhân vật và vật chính không bị nhoè.
  const TRUOC={
    la(x,w,h,r){for(let i=0;i<9;i++){const a=-1.15+i*.27+r()*.1,L=h*(.5+r()*.34);x.save();x.translate(w*.1,h*.98);x.rotate(a+.75);x.fillStyle=['#27543c','#34694a','#1f4636','#4a8255'][i%4];x.beginPath();x.moveTo(0,0);x.bezierCurveTo(-w*.1,-L*.35,-w*.07,-L*.8,0,-L);x.bezierCurveTo(w*.07,-L*.8,w*.1,-L*.35,0,0);x.fill();x.strokeStyle='#7fae7055';x.lineWidth=4;x.beginPath();x.moveTo(0,0);x.lineTo(0,-L*.94);x.stroke();x.restore()}},
    hoa(x,w,h,r){for(let i=0;i<11;i++){const X=w*(.08+.84*r()),Y=h*(.2+.5*r());x.strokeStyle='#3e6e47';x.lineWidth=9;x.beginPath();x.moveTo(w*.5+(X-w*.5)*.5,h);x.quadraticCurveTo(X,h*.8,X,Y);x.stroke();x.fillStyle=['#f08a78','#ffd37a','#fff0d6','#e86a5f'][i%4];for(let k=0;k<6;k++){x.beginPath();x.ellipse(X+cos(k*1.047)*w*.045,Y+sin(k*1.047)*w*.045,w*.04,w*.04,0,0,7);x.fill()}x.fillStyle='#c9762f';x.beginPath();x.arc(X,Y,w*.028,0,7);x.fill()}},
    canh(x,w,h,r){x.strokeStyle='#4b3427';x.lineWidth=17;x.beginPath();x.moveTo(0,h*.12);x.bezierCurveTo(w*.3,h*.1,w*.6,h*.3,w*.95,h*.42);x.stroke();for(let i=0;i<34;i++){const u=r(),X=u*w*.95,Y=h*(.12+.3*u*u)+(r()-.35)*h*.3;x.save();x.translate(X,Y);x.rotate(r()*3);x.fillStyle=['#4d8451','#6fa359','#386b48','#89b663'][i%4];x.beginPath();x.ellipse(0,0,w*.075,w*.03,0,0,7);x.fill();x.restore()}}
  };
  function truoc(g,kind,{pos=[1,.4,2.6],cao=1,mem=7,lat=false,seed=5,gio=.02}={}){
    if(!TRUOC[kind])throw Error('Không có tiền cảnh '+kind+'. Có: '+Object.keys(TRUOC).join(', '));
    const key=kind+mem+seed,map=shared[key]??=texture(canvas(640,640,(x,w,h)=>{const c=canvas(640,640,(y)=>{y.translate(48,48);TRUOC[kind](y,544,544,rnd(seed))});x.filter=`blur(${mem}px)`;x.drawImage(c,0,0)}));
    const m=add(g,new T.Mesh(new T.PlaneGeometry(cao,cao),new T.MeshBasicMaterial({map,transparent:true,depthWrite:false,side:T.DoubleSide})),pos);late.push(()=>{const d=dark();m.material.color.setRGB(lerp(.86,.42,d),lerp(.86,.36,d),lerp(.82,.44,d))});
    m.renderOrder=30;m.scale.x=lat?-1:1;m.userData.tienCanh=true;tick.push(t=>{m.rotation.z=gio*sin(t*.8+seed);m.rotation.y=Math.atan2(camera.position.x-m.getWorldPosition(V()).x,camera.position.z-m.getWorldPosition(V()).z)});
    return m;
  }
  // Ba lớp xa có sương, nhạt dần theo khoảng cách. Đêm tự sáng cửa sổ.
  function xa(g,kind='pho',{z=-9,y=-.4,rong=30,cao=9,mau}={}){
    const tone=mau||(kind==='pho'?['#8fb0b8','#a9c3c6','#c6d6d2']:['#6f9a84','#97b7a6','#bfd2c6']);
    for(let i=0;i<3;i++){
      const lit=[],r=rnd(i*19+(kind==='pho'?3:8)),c=canvas(2048,614,(x,w,h)=>{
        x.fillStyle=tone[i];
        if(kind==='pho'){for(let X=-20;X<w;){const W=70+r()*120,H=h*(.3+.5*r())*(1-.08*i);x.fillStyle=tone[i];x.fillRect(X,h-H,W+2,H);if(r()<.4)x.fillRect(X+W*.4,h-H-34,W*.2,36);
            for(let yy=h-H+22;yy<h-20;yy+=34)for(let xx=X+14;xx<X+W-18;xx+=26){x.fillStyle=i?'#ffffff16':'#ffffff26';x.fillRect(xx,yy,14,18);if(r()<.34)lit.push([xx,yy])}X+=W+(r()<.3?26:3)}}
        else{x.beginPath();x.moveTo(0,h);for(let X=0;X<=w;X+=8){const u=X/w*2*PI;x.lineTo(X,h*(.55-.09*i-.2*sin(u*(2+i)+i*2)-.09*sin(u*5+i)-.025*sin(u*17)))}x.lineTo(w,h);x.fill()}
        const f=x.createLinearGradient(0,h*.35,0,h);f.addColorStop(0,'#ffffff00');f.addColorStop(1,'#fff4e2aa');x.globalCompositeOperation='source-atop';x.fillStyle=f;x.fillRect(0,0,w,h)});
      const p=[0,y+cao/2+i*.35,z-i*3.2],k=1+i*.32,geo=new T.PlaneGeometry(rong*k,cao*k);
      const m=add(g,new T.Mesh(geo,new T.MeshBasicMaterial({map:texture(c),transparent:true,depthWrite:false})),p);m.renderOrder=-10-i;
      const n=lit.length?add(g,new T.Mesh(geo,new T.MeshBasicMaterial({map:texture(canvas(2048,614,x=>{x.fillStyle='#ffd58a';for(const [a,b] of lit)x.fillRect(a,b,14,18)})),transparent:true,depthWrite:false,blending:T.AdditiveBlending})),[p[0],p[1],p[2]+.02]):null;
      if(n)n.renderOrder=-9-i;
      late.push(()=>{const d=dark();m.material.color.copy(api.dome.dome.material.color).multiplyScalar(lerp(1,.75,d));if(n)n.material.opacity=clamp(d*1.6-.35)});
    }
  }

  // ---------- 6. Cảnh vẫn sống ----------
  function rem(g,{pos=[0,1.6,-1.3],w=.62,h=1.9,color='#f3dcae',gio=1,seed=1}={}){
    const geo=new T.PlaneGeometry(w,h,28,14),base=geo.attributes.position.array.slice(),m=add(g,new T.Mesh(geo,new T.MeshStandardMaterial({color,roughness:.95,side:T.DoubleSide,emissive:color,emissiveIntensity:.06})),pos);
    m.castShadow=false;m.receiveShadow=true;
    tick.push(t=>{if(!shown(g))return;const p=geo.attributes.position;for(let i=0;i<p.count;i++){const x=base[i*3],y=base[i*3+1],k=(.5-y/h),wave=gio*k*k*(.075*sin(t*.9+seed)+.035*sin(t*1.7+seed*2+y*2));
      p.setXYZ(i,x*(1-.1*k*sin(t*.7+seed)),y,.03*cos(x/w*2*PI*4.5)*(1-.25*k)+wave+.02*k*sin(t*1.3+x*7))}p.needsUpdate=true;geo.computeVertexNormals()});
    return m;
  }
  function la(g,{pos=[0,1.6,0],vung=[4,3.2,3],so=16,mau=['#e8a13c','#d5713a','#9ab652'],seed=4}={}){
    const geo=new T.CircleGeometry(.035,7);geo.scale(1,.5,1);const m=new T.InstancedMesh(geo,new T.MeshStandardMaterial({side:T.DoubleSide,roughness:.8}),so),q=new T.Object3D(),r=rnd(seed),a=[],c=new T.Color();
    for(let i=0;i<so;i++){a.push([r(),r(),r(),.5+r(),r()*7]);m.setColorAt(i,c.set(mau[i%mau.length]))}
    m.castShadow=true;m.frustumCulled=false;add(g,m,pos);
    tick.push(t=>{a.forEach(([x,y,z,v,s],i)=>{const u=(y+t*.075*v)%1,e=min(1,8*u,8*(1-u));q.position.set((x-.5)*vung[0]+.28*sin(t*.9*v+s),(.5-u)*vung[1],(z-.5)*vung[2]+.12*cos(t*.7+s));q.rotation.set(t*1.3*v+s,t*.8+s,t*1.1*v);q.scale.setScalar(e);q.updateMatrix();m.setMatrixAt(i,q.matrix)});m.instanceMatrix.needsUpdate=true});
    return m;
  }
  function hoi(g,{pos=[0,1,0],cao=.32,rong=.12,manh=.3}={}){
    const n=6,list=Array.from({length:n},()=>add(g,tamMem(new T.MeshBasicMaterial({map:soft(),transparent:true,depthWrite:false,color:'#fff8ec'})),pos));
    list.forEach(s=>{s.renderOrder=18;s.userData.skipAO=true});
    tick.push(t=>list.forEach((s,i)=>{const u=(t*.3+i/n)%1;s.position.set(pos[0]+.025*sin(t*1.1+i*2.4+u*4)*(.4+u),pos[1]+cao*u,pos[2]);s.scale.set(rong*(.35+u),rong*(.6+1.3*u),1);s.material.opacity=manh*sin(PI*u)*(1-.4*u)}));
    return list;
  }

  // ---------- 7. Vật chính ----------
  const CHAT={
    'dong':   {color:'#c98a3c',metalness:.92,roughness:.3,env:1.5,mon:'#f3cf86',vet:.5,noi:.35},
    'son-mai':{color:'#9c2b22',metalness:.08,roughness:.2,env:1.2,mon:'#d99a54',vet:.32,noi:.1,clear:1},
    'go-cu':  {color:'#8d5733',metalness:0,roughness:.62,env:.6,mon:'#d8a56d',vet:.18,noi:.7},
    'giay':   {color:'#c6362f',metalness:0,roughness:.74,env:.45,mon:'#f0d2b8',vet:.14,noi:.4},
    'su':     {color:'#eef0e6',metalness:0,roughness:.16,env:1.1,mon:'#cfd8d2',vet:.4,noi:.05,clear:1},
    'thep':   {color:'#aeb6ba',metalness:.95,roughness:.34,env:1.5,mon:'#f1f4f4',vet:.5,noi:.3}
  };
  // Mép mòn tính theo khoảng cách tới cạnh khối. Vệt sáng chạy khi máy hoặc vật xoay, cộng một nhịp quét nhẹ.
  function chat(kind,{color,size=[1,1,1],mon=.012,quet=6,...o}={}){
    const c=CHAT[kind];if(!c)throw Error('Không có chất liệu '+kind+'. Có: '+Object.keys(CHAT).join(', '));
    const m=new T.MeshPhysicalMaterial({color:color||c.color,metalness:c.metalness,roughness:c.roughness,envMapIntensity:c.env,clearcoat:c.clear||0,clearcoatRoughness:.12,...o});
    const u={half14:{value:V(...size).multiplyScalar(.5)},worn14:{value:new T.Color(c.mon)},edge14:{value:mon},grain14:{value:c.noi},sweep14:{value:V(quet,c.vet,0)},time};
    m.onBeforeCompile=s=>{Object.assign(s.uniforms,u);
      s.vertexShader='varying vec3 op14;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nop14=position;');
      s.fragmentShader=`uniform vec3 half14,worn14,sweep14;uniform float edge14,grain14,time;varying vec3 op14;
        float h14(vec3 p){p=fract(p*.3183+vec3(.1,.2,.3));p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
        float n14(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(mix(mix(h14(i),h14(i+vec3(1,0,0)),f.x),mix(h14(i+vec3(0,1,0)),h14(i+vec3(1,1,0)),f.x),f.y),mix(mix(h14(i+vec3(0,0,1)),h14(i+vec3(1,0,1)),f.x),mix(h14(i+vec3(0,1,1)),h14(i+vec3(1,1,1)),f.x),f.y),f.z);}
        `+s.fragmentShader.replace('#include <roughnessmap_fragment>',`#include <roughnessmap_fragment>
        vec3 d14=max(half14-abs(op14),vec3(0.));float a14=min(d14.x,min(d14.y,d14.z)),b14=max(min(d14.x,d14.y),min(max(d14.x,d14.y),d14.z));
        float g14=n14(op14*vec3(38.,9.,38.)),w14=1.-smoothstep(edge14*.25,edge14*(.5+1.3*n14(op14*31.)),b14);
        w14*=smoothstep(.22,.6,n14(op14*19.+4.));
        diffuseColor.rgb*=1.-grain14*.42*(g14-.35);diffuseColor.rgb=mix(diffuseColor.rgb,worn14,w14*.62);
        roughnessFactor=clamp(roughnessFactor+grain14*.3*(g14-.5)+w14*.12,.06,1.);`)
        .replace('#include <opaque_fragment>',`float q14=fract(time/max(.1,sweep14.x))*3.4-1.2;vec3 e14=op14/max(half14,vec3(.001));
        float line14=(e14.x+.45*e14.y+.45*e14.z)*.5;outgoingLight+=vec3(1.,.94,.82)*sweep14.y*exp(-pow((line14-q14)*7.,2.))*(1.-roughnessFactor*.6)*(.35+.65*max(diffuseColor.r,max(diffuseColor.g,diffuseColor.b)));
        #include <opaque_fragment>`)};
    m.customProgramCacheKey=()=>'dep14-chat';return m;
  }
  function dinh(g,points,{r=.012,chatLieu}={}){
    const m=new T.InstancedMesh(new T.SphereGeometry(r,16,10,0,2*PI,0,PI/2),chatLieu||new T.MeshStandardMaterial({color:'#d9a552',metalness:.9,roughness:.28,envMapIntensity:1.5}),points.length),q=new T.Object3D();
    points.forEach(([x,y,z,nx=0,ny=1,nz=0],i)=>{q.position.set(x,y,z);q.quaternion.setFromUnitVectors(V(0,1,0),V(nx,ny,nz).normalize());q.updateMatrix();m.setMatrixAt(i,q.matrix)});
    m.castShadow=true;g.add(m);return m;
  }

  // ---------- Gắn vào vòng vẽ ----------
  let grade,edge,raw=null,focus=V(),bound=false;
  const face={value:V(1,1,1)};
  function faces(){
    for(const {mesh} of api.actors.values()){
      const m=mesh.material,before=m.onBeforeCompile,key=m.customProgramCacheKey();
      m.customProgramCacheKey=()=>key+'-dep14';
      m.onBeforeCompile=function(s,r){before.call(this,s,r);s.uniforms.face14=face;
        if(!s.fragmentShader.includes('#include <opaque_fragment>'))throw Error('dep14: vật liệu nhân vật lạ');
        s.fragmentShader='uniform vec3 face14;\n'+s.fragmentShader.replace('#include <opaque_fragment>',`{float w=smoothstep(.55,.82,min(diffuseColor.r,min(diffuseColor.g,diffuseColor.b)));
          float mid=dot(face14,vec3(.3333));outgoingLight*=mix(vec3(mix(1.,mid,.55)),face14,w);}
          #include <opaque_fragment>`)};
      m.needsUpdate=true;
    }
  }
  function findGrade(){
    const r=renderer.render;renderer.render=function(sc,...a){const u=sc.material?.uniforms;if(u?.uGain&&u.uVig)grade=u;return r.call(this,sc,...a)};
    try{api.post.render()}finally{renderer.render=r}
    if(!grade)throw Error('dep14: không thấy lớp chỉnh màu');
  }
  const lamps=()=>[rig.key,rig.sky,rig.fill,edge].filter(Boolean);
  // three 0.160 chưa có scene.environmentIntensity. Đừng tạo thuộc tính ấy: v9.js thấy nó thì thôi chỉnh từng vật liệu,
  // đồ vật cả phim sẽ giữ độ sáng của cảnh được vẽ đầu tiên. nen vì vậy nhân thẳng vào vật liệu, trả lại mức cũ ở khung sau.
  function nenVat(low){
    const cu=new Map();
    if(low!==1)scene.traverse(o=>{for(const m of [o.material].flat())if(m?.isMeshStandardMaterial&&!m.envMap&&!cu.has(m)){cu.set(m,m.envMapIntensity);m.envMapIntensity*=low}});
    return cu;
  }
  // Tấm đo mức 1, không lên hình. Bước rà trước khi xuất (motion14.mjs) đọc nó để chặn cảnh có đồ vật sáng sai giờ.
  const tamDo=new T.Mesh(new T.BufferGeometry(),new T.MeshStandardMaterial());tamDo.visible=false;tamDo.userData.dep14=true;scene.add(tamDo);
  window.__sangDoVat=()=>tamDo.material.envMapIntensity;
  function gan(){
    if(bound)throw Error('dep14 đã gắn');bound=true;
    edge=scene.children.find(o=>o.isDirectionalLight&&o!==rig.key&&o!==rig.fill);
    faces();
    const inner=api.pose;
    api.pose=t=>{
      if(raw){lamps().forEach((l,i)=>l.intensity=raw.l[i]);rig.key.position.copy(raw.p);raw.vat.forEach((v,m)=>{m.envMapIntensity=v});face.value.set(1,1,1);raw=null}
      inner(t);
      if(!grade)findGrade();
      const s=shotAtTime(t),d=s.dep||{},m=MAU[d.mau];
      const low=d.nen??1,sun=d.nang??1;
      raw={l:lamps().map(l=>l.intensity),vat:nenVat(low),p:rig.key.position.clone()};
      if(d.huong)rig.key.position.fromArray(d.huong);
      rig.sky.intensity*=low;rig.fill.intensity*=lerp(1,low,.6);rig.key.intensity*=sun;shared.nang=sun;
      if(edge&&d.vien!=null)edge.intensity=d.vien;
      if(m){grade.uLift.value.set(...m.lift);grade.uGain.value.set(...m.gain);grade.uSat.value.set(...m.sat);grade.uVig.value=m.vig}
      // Mặt giữ sáng khi giảm ánh sáng nền.
      const lift=(d.mat??1)*(1+.42*(1-low));face.value.set(...(m?m.mat:[1,1,1])).multiplyScalar(lift);
      const c=cameraAt(s,clamp(t*30,0,plan.frames-1));focus.fromArray(c.look);focus.y=0;
      time.value=t;for(const fn of tick)fn(t,s);
    };
    const paint=api.post.render,sm=renderer.shadowMap;
    api.post.render=function(...args){
      const key=rig.key,pos=key.position.clone(),aim=key.target.position.clone(),sun=pos.clone().normalize(),auto=sm.autoUpdate;
      for(const c of curtains)if(!c.done&&shown(c.g))fitWall(c);
      // Giữ khoảng cách đèn như lõi, để đồi và nhà xa phía sau không che nắng cả sân.
      // Bám điểm nhìn, làm tròn theo ô bóng để mép bóng không rung khi máy trôi.
      const cam=key.shadow.camera,step=(cam.right-cam.left)/key.shadow.mapSize.x,x=V().crossVectors(V(0,1,0),sun).normalize(),y=V().crossVectors(sun,x);
      const at=focus.clone(),dx=at.dot(x),dy=at.dot(y);at.addScaledVector(x,Math.round(dx/step)*step-dx).addScaledVector(y,Math.round(dy/step)*step-dy);
      key.target.position.copy(at);key.position.copy(at).addScaledVector(sun,max(6,pos.length()));key.target.updateMatrixWorld();key.updateMatrixWorld();
      for(const fn of late)fn(sun);
      sm.autoUpdate=false;sm.needsUpdate=true;
      try{drawMirror();return paint.apply(this,args)}
      finally{sm.autoUpdate=auto;key.position.copy(pos);key.target.position.copy(aim);key.target.updateMatrixWorld()}
    };
  }
  return api.dep14={gan,nang,den,san,chatSan,nuoc,co,chieu,bongLa,suong,tang,truoc,xa,rem,la,hoi,chat,dinh,MAU,SAN:Object.keys(SAN),mirrors,curtains};
}
