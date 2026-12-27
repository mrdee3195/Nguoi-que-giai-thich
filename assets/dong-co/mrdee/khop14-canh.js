// Nối khớp tay V14 vào cảnh: gọi ở bước cuối trước khi vẽ, đặt nắm tay trước vật, ghi nhật ký cho máy soi.
import {THREE as T,setNoInk,UNIT} from '../dong-co.js';
import {onCardV9} from '../v9.js';
import {khopTay,khopChan,gapGoi,tayDanh,nguoi,DANG14} from './khop14.js';
import {caiDang} from './dang14.js';
import {hongX} from './ong14.js';
import {namNgua} from './dong-tac14.js';
import {actorAt,stepV9} from '../nhip-v9.js';
const em=x=>{x=Math.min(1,Math.max(0,x));return x*x*(3-2*x)};

function anhNam(){
  const c=document.createElement('canvas');c.width=c.height=128;
  const g=c.getContext('2d');g.translate(64,64);
  window.StickKit.namTay(g,0,0,640,0);
  const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;return t;
}
export function caiKhop(api){
  const p=api.plan;
  if(p.khop14!==1)return;
  window.__phim14={api,T,st:{}}; // cho máy kiểm do-phim14.mjs đọc tư thế từng vai
  const tia=new T.Raycaster(),V=(...a)=>new T.Vector3(...a);
  let anh,nhat={},soi=false,cho=[];
  const nam=new Map();
  function tamNam(key){
    if(!nam.has(key)){
      anh??=anhNam();
      const m=new T.Mesh(new T.PlaneGeometry(.2*UNIT,.2*UNIT),new T.MeshBasicMaterial({map:anh,transparent:true,alphaTest:.5,side:T.DoubleSide}));
      m.castShadow=m.receiveShadow=false;setNoInk(m);m.name='nam-tay '+key;m.visible=false;api.scene.add(m);nam.set(key,m);
    }
    return nam.get(key);
  }
  // dang14: khuỷu thật, viền mịn, mũi giày hướng ra máy, chân ngồi không lún sàn. Tập cũ không có cờ này nên hình giữ nguyên.
  const dang=p.dang14===1;
  for(const [id,h] of api.actors){h.spec.khop14=true;if(dang)h.spec.dang14=DANG14}
  // Điểm trên tấm nhân vật ra tọa độ thế giới.
  function raDoi(mesh,st,[x,y]){
    const c=api.camera.position,n=V(c.x-st.x,0,c.z-st.z).normalize(),dau=st.flip?-1:1;
    return V(st.x,st.y||0,st.z).add(V(n.z,0,-n.x).multiplyScalar(x*dau*UNIT*mesh.scale.x)).add(V(0,-y*UNIT*mesh.scale.y,0));
  }
  // Nắm tay nằm ngay trước mặt vật, thu nhỏ theo phối cảnh để khớp đúng bàn tay đã vẽ.
  function datNam(id,k,mesh,st,tin,vat){
    const eye=api.camera.position,h=raDoi(mesh,st,tin.tay),d=h.distanceTo(eye),huong=h.clone().sub(eye).normalize();
    let gan=d;
    if(vat){
      vat.updateWorldMatrix(true,true);tia.set(eye,huong);tia.near=Math.max(.01,d-.6);tia.far=d+.3;
      const hit=tia.intersectObject(vat,true).find(x=>{let o=x.object;while(o&&o.visible)o=o.parent;return !o});
      if(hit)gan=Math.min(d,hit.distance);
    }
    gan-=.012;
    const m=tamNam(id+k),e=raDoi(mesh,st,tin.khuyu).sub(h).applyQuaternion(api.camera.quaternion.clone().invert());
    m.position.copy(eye).addScaledVector(huong,gan);m.quaternion.copy(api.camera.quaternion);
    m.rotateZ(Math.atan2(e.y,e.x)-Math.PI/2);m.scale.setScalar(gan/d*mesh.scale.y);m.visible=true;
  }
  // Dò mặt chăn, mặt gối từ trên xuống rồi tìm mặt phẳng dốc thấp nhất mà cả người nằm không lún chỗ nào.
  const giuongDo=new Map();
  function matNam(giuong,[x,y,z],dau){
    const key=[giuong.uuid,x,z,dau].join();
    if(giuongDo.has(key))return giuongDo.get(key);
    giuong.updateWorldMatrix(true,true);
    const diem=[];let tot;
    for(let s=-.8;s<=.95;s+=.05)for(let l=-.28;l<=.281;l+=.07){
      tia.set(V(x-Math.sin(dau)*s+Math.cos(dau)*l,y+2,z-Math.cos(dau)*s-Math.sin(dau)*l),V(0,-1,0));tia.near=0;tia.far=4;
      const h=tia.intersectObject(giuong,true)[0]?.point.y;
      if(h!==undefined&&h<y+.55)diem.push([s,h]);
    }
    for(let goi=0;goi<=.5;goi+=.02){
      const k=Math.tan(goi),cao=Math.max(y-.3,...diem.map(([s,h])=>h-s*k)),ho=diem.reduce((t,[s,h])=>t+cao+s*k-h,0);
      if(!tot||ho<tot.ho)tot={ho,goi,y:cao};
    }
    giuongDo.set(key,tot);return tot;
  }
  api.khop14={
    /** Ngồi lên ngựa, xe, yên cao. Gọi trong perform10, máy nhìn ngang. Điểm tính bằng mét trong cảnh.
     * yen: chỗ mông chạm · chan: chỗ bàn chân bên gần máy · tay: {L,R} điểm nắm · mat: 1 nhìn sang phải máy, −1 sang trái.
     * goi: hướng gối trong hệ nhân vật (x dương là phía mặt) · nga: gập người ra trước · giau: 'xa' giấu chân bên kia, 'hai' giấu cả hai (trong ô tô).
     * giau 'khong' và chanXa: hiện cả chân bên kia, đặt bàn chân ở điểm chanXa. xoay: 1 là ba phần tư, tới 2 là gần nghiêng hẳn.
     * truoc: đẩy tấm người về phía máy, bằng nửa bề ngang con ngựa hay cái xe. */
    ngoi({id,st},{yen,chan,tay={},mat=1,goi=[1,-.35],nga=0,giau='xa',chanXa,xoay=1,truoc=0,vat,nam=true}){
      const {mesh,spec}=api.actors.get(id),co=mesh.scale.x,c=api.camera.position,n=V(c.x-yen[0],0,c.z-yen[2]).normalize();
      const {foot,hong}=nguoi(spec);
      st.flip=mat<0;st.foot=foot;
      st.x=yen[0]+n.x*truoc;st.z=yen[2]+n.z*truoc;st.y=yen[1]+(hong+.06)*UNIT*mesh.scale.y;st.contactShadow=false;
      const a=st.anim;for(const k of ['stepX','footL','footR','liftL','liftR','handL','handR'])delete a[k];
      a.bend=(a.bend||0)+nga;a.xoay=xoay;a.anChan=giau==='hai'?'LR':giau==='xa'?'R':''; // xoay ngang thì chân gần máy là chân L
      st.pose={...st.pose,lean:0};
      if(chan&&giau!=='hai'){
        const v=onCardV9(api.camera,[st.x,st.y,st.z],chan),{w}=nguoi(spec,foot,xoay),h=hongX(w,xoay)+.02;
        a.footL=mat*v.x/co+h;a.liftL=v.y/co;a.footR=a.footL;a.liftR=a.liftL;
        if(chanXa){const v=onCardV9(api.camera,[st.x,st.y,st.z],chanXa);a.footR=mat*v.x/co-h;a.liftR=v.y/co}
        // Tấm người đứng chéo với máy thì điểm chiếu tụt dưới sàn vài phân. Nhấc bàn chân cho đế nằm đúng trên sàn.
        if(dang)for(const s of ['L','R'])a['lift'+s]=Math.max(a['lift'+s],((s==='R'&&chanXa||chan)[1]+.006-st.y)/UNIT/co);
        Object.assign(a,gapGoi(spec,{foot,anim:a},goi));
      }
      st.dongTac14='ngoi';st.propKey=[st.propKey,'ngoi'];
      for(const k in tay)api.khop14.cham({id,st},k,tay[k],{nam,vat});
    },
    /** Nằm ngửa trên giường, nhìn từ trên xuống. Gọi trong perform10. Tấm người ngả hẳn ra theo giường thay vì dựng đứng.
     * hong: [x,y,z] chỗ mông trên mặt nệm · dau: hướng đầu giường, rad quanh trục đứng, 0 là đầu ở phía −z · t: giây kể từ lúc ngồi trên giường.
     * goi: độ dốc từ chân lên đầu, rad, để đầu gối lên mặt gối thay vì lún vào. giuong: khối 3D của giường, đưa vào thì tự dò mặt chăn gối để tính độ cao và goi. tat: màu tất, lên giường thì không đi giày. nga: góc ngả lúc còn ngồi. Máy nên nhìn xuống 50 đến 65 độ. */
    nam({id,st},{hong,dau=0,t,nga=.5,goi=.2,giuong,tat='#e9e2d4'}){
      if(giuong){const m=matNam(giuong,hong,dau);hong=[hong[0],m.y,hong[2]];goi=m.goi}
      const {mesh}=api.actors.get(id),q=namNgua(t),goc=nga+(Math.PI/2-goi-nga)*q.nga,co=UNIT*mesh.scale.y;
      // Gốc tấm là mép dưới bàn chân. Chân duỗi ra thì gốc lùi về cuối giường, mông và đầu ở yên.
      const lui=(q.foot-1.76)*co,u=V(-Math.sin(dau)*Math.sin(goc),Math.cos(goc),-Math.cos(dau)*Math.sin(goc));
      st.x=hong[0]-u.x*lui;st.y=hong[1]+.02-u.y*lui;st.z=hong[2]-u.z*lui;st.nam14d={goc,dau};
      st.foot=q.foot;st.flip=false;st.contactShadow=false;Object.assign(st.anim,q.anim);
      for(const k of ['handL','handR','stepX'])delete st.anim[k];
      const g=khopChan(api.actors.get(id).spec,{foot:q.foot,anim:st.anim});
      st.pose={...st.pose,lean:0,bend:0,armL:q.arm.L,armR:q.arm.R,legL:g.legL,legR:g.legR};st.anim.goiL=g.goiL;st.anim.goiR=g.goiR;
      if(q.expr)st.expr=q.expr;if(tat)st.anim.shoes=tat;st.dongTac14='nam';st.propKey=[st.propKey,'nam'];
    },
    /** Đưa tay tới điểm 3D. Gọi trong perform10: api.khop14.cham(ctx,'R',[x,y,z],{k:1,nam:true,vat:khoi3D}). */
    cham({id,st},k,diem,{k:luc=1,nam=true,vat}={}){
      if(!(luc>0)||!diem)return;
      const co=api.actors.get(id).mesh.scale.x,v=onCardV9(api.camera,[st.x,st.y||0,st.z],diem);
      st.anim['hand'+k]=[(st.flip?-1:1)*v.x/co,-v.y/co,luc];
      if(nam&&luc>.6)(st.nam14??={})[k]={vat};
    }
  };
  // Đi ngang màn hình thì quay người về phía đi, giữ nguyên cả cảnh. Quay ra trước lúc dừng sẽ thành đứng dạng chân.
  // Ghi "xoay14":false ở vai trong cảnh để giữ mặt nhìn thẳng, ví dụ vừa đi lùi vừa nói với khán giả.
  api.dau10=({id,st,t,shot})=>{
    const a=shot.actors[id]||{};
    // Trả tấm người về cỡ thường trước, vì điểm nắm tay và chỗ ngồi tính theo cỡ tấm. Bài kho sẽ phóng lại ở bước cuối.
    datTam(api.actors.get(id),{});
    if(!a.to||a.khop14===false||a.xoay14===false||st.back||st.draw14)return;
    const f=t*30,v=V(...a.to).sub(V(...a.pos)),xa=v.length(),truc=V(1,0,0).applyQuaternion(api.camera.quaternion),ngang=v.dot(truc);
    const X=em(xa/.35)*em(Math.abs(ngang)/Math.max(xa,1e-4)*1.4);
    if(X<.002)return;
    const s=st.anim;st.flip=ngang<0;
    Object.assign(s,stepV9(Math.abs(V(...actorAt(a,shot,f)).sub(V(...a.pos)).dot(truc))),{headDy:s.headDy});
    s.xoay=X;st.pose={...st.pose};
    // Tay đánh ngược chân cùng bên.
    for(const k of ['L','R']){const c=st.pose['arm'+k]||[k==='L'?-.2:.2,.7,0],d=tayDanh(s['foot'+k]);st.pose['arm'+k]=[0,1,2,3].map(i=>(c[i]||0)+((d[i]||0)-(c[i]||0))*X)}
  };
  if(dang)caiDang(api);
  const datTam=(hero,st)=>{
    // Động tác kho vẽ người nhỏ hơn 78/124. Phóng cả tấm lên để đầu bằng các cảnh khác.
    const k=st.phong14||1,cu=hero.phong14||1;
    if(k!==cu){for(const m of [hero.mesh,hero.shadowTwin])m.scale.multiplyScalar(k/cu);hero.phong14=k}
    const n=st.nam14d;
    if(!n&&!hero.nam14d)return;
    hero.nam14d=n;
    for(const m of [hero.mesh,hero.shadowTwin]){m.rotation.order='YXZ';m.rotation.x=n?-n.goc:0;if(n)m.rotation.y=n.dau}
    // Bóng mỏng ngay dưới lưng, để thấy người nằm trên nệm chứ không đứng trước giường.
    if(n&&!hero.bong14){
      const m=hero.bong14=new T.Mesh(hero.mesh.geometry,new T.MeshBasicMaterial({color:'#0d0a18',transparent:true,opacity:.34,depthWrite:false,alphaTest:.3}));
      m.castShadow=m.receiveShadow=false;setNoInk(m);m.renderOrder=-1;m.position.set(.055,-.05,-.012);hero.mesh.add(m);
    }
    if(hero.bong14){hero.bong14.visible=!!n;hero.bong14.material.map=hero.mesh.material.map}
    hero.mesh.userData.billboard=!n;hero.shadowTwin.userData.shadowTwin=!n;
  };
  api.cuoi10=({id,st,shot})=>{
    const a=shot.actors[id]||{},hero=api.actors.get(id);
    datTam(hero,st);
    if(a.khop14===false||st.draw14&&!st.khop14)return !soi;
    const r=khopTay(hero.spec,st,{chiChan:a.khop14==='chan'});
    st.pose=r.pose;st.anim=r.anim;window.__phim14.st[id]=st;
    if(!soi&&!st.back){
      const giu={...st.nam14};
      for(const b of api.props.values())if(b.pivot.visible&&b.state?.owner===id&&b.state.weight>.6)giu[b.state.side]??={vat:b.pivot};
      for(const k in giu)if(r.tin[k].hut*UNIT<.05)cho.push([id,k,hero.mesh,st,r.tin[k],giu[k].vat]);
    }
    const c=api.camera,thay=y=>{const q=raDoi(hero.mesh,st,[0,y]).project(c);return q.z<1&&Math.abs(q.x)<1.05&&Math.abs(q.y)<1.05};
    if(st.visible!==false&&!st.back&&(thay(-2.68)||thay(-1.6))){
      const f=nguoi(hero.spec,st.foot).foot,chan={};
      for(const [s,k] of [[-1,'L'],[1,'R']]){
        const x=s*(.02+.2*(1-.5*(st.anim.xoay||0)))+(st.anim['foot'+k]??s*(st.anim.stepX||0)),nhac=st.anim['lift'+k]||0,w=raDoi(hero.mesh,st,[x,-nhac]);
        chan[k]={x:w.x,z:w.z,buoc:x,nhac,dai:Math.hypot(x-s*.2,f-1.33-nhac)};
      }
      nhat[id]={L:r.tin.L,R:r.tin.R,chan,co:hero.mesh.scale.y,huong:st.flip?1:0,
        dongTac:!!st.dongTac14,bay:!!st.bay14,truot:a.truot14===true||!!st.dongTac14||(st.foot||2.68)<2.3||!!a.sit};
    }
    return !soi;
  };
  const pose=api.pose;
  // Đặt nắm tay sau cùng, khi mọi vật đã ở đúng chỗ của khung này. Làm sớm hơn thì tua nhảy cóc sẽ ra hình khác.
  api.pose=t=>{nhat={};cho=[];for(const m of nam.values())m.visible=false;pose(t);for(const x of cho)datNam(...x)};
  // Chỉ tính tư thế, không vẽ, để soi trọn phim thật nhanh.
  window.__soiKhop=t=>{soi=true;try{api.pose10(t);return nhat}finally{soi=false}};
}

