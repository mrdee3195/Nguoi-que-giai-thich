// Cho mẫu 3D đúc một khối cử động: ngựa phi, bánh xe quay. Tính theo thời gian nên tua kiểu gì cũng ra cùng hình.
import {THREE as T} from '../dong-co.js';
const kep=(x,a=0,b=1)=>Math.min(b,Math.max(a,x)),em=x=>{x=kep(x);return x*x*(3-2*x)};

/** Nướng mẫu của api.model về hệ thẳng: đầu hướng +x, đáy ở y=0, tâm ở giữa. quay: góc xoay (rad) để đầu mẫu về +x.
 * Trả {nhom, khoi:[{mesh,goc}], hop}. nhom đặt vào phòng như mọi vật khác. */
export function nuong(model,{quay=0}={}){
  const goc=model.pivot,cha=goc.parent;goc.removeFromParent();goc.position.set(0,0,0);goc.rotation.set(0,quay,0);goc.updateMatrixWorld(true);
  const nhom=new T.Group(),khoi=[],hop=new T.Box3();
  goc.traverse(o=>{if(!o.isMesh)return;
    const g=o.geometry.clone(),p=g.attributes.position,a=new Float32Array(p.count*3),v=new T.Vector3();
    for(let i=0;i<p.count;i++){v.fromBufferAttribute(p,i).applyMatrix4(o.matrixWorld);v.toArray(a,i*3);hop.expandByPoint(v)}
    const n=g.attributes.normal;if(n){const m=new T.Matrix3().getNormalMatrix(o.matrixWorld),b=new Float32Array(n.count*3);for(let i=0;i<n.count;i++){v.fromBufferAttribute(n,i).applyMatrix3(m).normalize();v.toArray(b,i*3)}g.setAttribute('normal',new T.BufferAttribute(b,3))}
    g.setAttribute('position',new T.BufferAttribute(a,3));
    const mesh=new T.Mesh(g,o.material);mesh.castShadow=mesh.receiveShadow=true;mesh.frustumCulled=false;nhom.add(mesh);khoi.push({mesh,goc:a})});
  const c=hop.getCenter(new T.Vector3());
  for(const {goc:a} of khoi)for(let i=0;i<a.length;i+=3){a[i]-=c.x;a[i+1]-=hop.min.y;a[i+2]-=c.z}
  hop.translate(new T.Vector3(-c.x,-hop.min.y,-c.z));
  for(const k of khoi){k.goc=k.mesh.geometry.attributes.position.array.slice();k.mesh.geometry.computeBoundingSphere()}
  cha?.add(nhom);return {nhom,khoi,hop};
}
/** Bánh xe quay. banh: [{x,y,r,z?}] tâm và bán kính, z=[nhỏ,lớn] nếu chỉ lấy một phần bề ngang. Trả hàm(góc rad).
 * Mẫu đúc liền: càng xe, chắn bùn dính vào bánh. Chỉ quay mặt lưới nằm trọn trong bánh, mặt nào vắt ra ngoài thì đứng yên, không bị kéo giãn. */
export function banhXe(vat,banh){
  const ds=vat.khoi.map(k=>{
    const g=k.mesh.geometry.index?k.mesh.geometry.toNonIndexed():k.mesh.geometry,p=g.attributes.position,goc=p.array.slice(),l=[];
    k.mesh.geometry=g;k.goc=goc;
    const trong=(i,b)=>Math.hypot(goc[i]-b.x,goc[i+1]-b.y)<b.r&&(!b.z||Math.abs(goc[i+2])>=b.z[0]&&Math.abs(goc[i+2])<=b.z[1]);
    for(let i=0;i<goc.length;i+=9){const b=banh.find(b=>trong(i,b)&&trong(i+3,b)&&trong(i+6,b));if(b)for(const n of [0,3,6])l.push(i+n,b.x,b.y)}
    return {p,goc,l}});
  return g=>{const c=Math.cos(g),s=Math.sin(g);for(const {p,goc,l} of ds){const a=p.array;
    // Chạy về +x thì bánh quay theo chiều kim đồng hồ.
    for(let j=0;j<l.length;j+=3){const i=l[j],x=goc[i]-l[j+1],y=goc[i+1]-l[j+2];a[i]=l[j+1]+x*c+y*s;a[i+1]=l[j+2]-x*s+y*c}p.needsUpdate=true}};
}
/** Ngựa phi từ mẫu đứng yên. Đầu mẫu hướng +x. Trả hàm(vòng chân, mức 0..1).
 * hong: độ cao gốc chân · goi: độ cao khớp gối. Bốn chân tự dò từ móng lên, đuôi và bụng không bị kéo theo. */
export function nguaPhi(vat,{hong,goi}){
  const P=[];for(const {goc} of vat.khoi)for(let i=0;i<goc.length;i+=3)if(goc[i+1]<hong)P.push([goc[i],goc[i+1],goc[i+2]]);
  // Bốn móng: gom các điểm sát đất.
  const mong=P.filter(p=>p[1]<hong*.1),cum=[];
  for(const p of mong){const c=cum.find(c=>Math.hypot(c.x/c.n-p[0],c.z/c.n-p[2])<.13);if(c){c.x+=p[0];c.z+=p[2];c.n++}else cum.push({x:p[0],z:p[2],n:1})}
  cum.sort((a,b)=>b.n-a.n);if(cum.length<4)throw Error('nguaPhi: không tìm đủ bốn móng, thử lại chiều cao mẫu');
  const B=16,lop=y=>Math.min(B-1,Math.max(0,Math.floor(y/hong*B))),theo=Array.from({length:B},()=>[]);for(const p of P)theo[lop(p[1])].push(p);
  const chan=cum.slice(0,4).map(c=>{let x=c.x/c.n,z=c.z/c.n;const truc=[];
    for(let b=0;b<B;b++){let sx=0,sz=0,n=0;if(b/B<.78)for(const p of theo[b])if(Math.hypot(p[0]-x,p[2]-z)<.115){sx+=p[0];sz+=p[2];n++}if(n>4){x=sx/n;z=sz/n}truc.push([x,z])}
    return {truc,x:truc[B-1][0],z:truc[0][1],truoc:c.x/c.n>0}});
  // Nước đại: hai chân sau đạp trước, hai chân trước vươn theo. Chân gần, chân xa lệch nhau một chút.
  for(const [t,f] of [[true,.5],[false,0]])chan.filter(c=>c.truoc===t).sort((a,b)=>b.z-a.z).forEach((c,i)=>c.pha=f+i*.12);
  const ds=vat.khoi.map(({mesh,goc})=>{const l=[];for(let i=0;i<goc.length;i+=3){const X=goc[i],Y=goc[i+1],Z=goc[i+2];if(Y>=hong)continue;
    let c=0,gan=9;chan.forEach((q,j)=>{const [x,z]=q.truc[lop(Y)],e=Math.hypot(X-x,Z-z);if(e<gan){gan=e;c=j}});
    const u=Y/hong,ban=.13+.1*em((u-.5)/.4),w=em((hong-Y)/(hong*.34))*em(1-(gan-ban)/.07)*(chan[c].truoc?1:em(1-(chan[c].truc[lop(Y)][0]-X-.075)/.04)); // đuôi rủ sát sau chân
    if(w>0)l.push([i,c,w,em((goi-Y)/(goi*.3)+.15)])}
    return {p:mesh.geometry.attributes.position,goc,l}});
  return (vong,muc=1)=>{
    const g=chan.map(c=>{const a=(vong+c.pha)*Math.PI*2;
      // Chân đưa ra trước thì co khớp lại, chân đạp về sau thì duỗi.
      return [muc*(.5*Math.sin(a)+(c.truoc?.06:-.04)),muc*Math.max(0,Math.cos(a))*(c.truoc?1.1:-.9)]});
    for(const {p,goc,l} of ds){const a=p.array;
      for(const [i,c,w,k] of l){
        const [d,co]=g[c],q=chan[c];let X=goc[i],Y=goc[i+1];
        if(k){const e=co*k,ox=q.truc[lop(goi)][0],dx=X-ox,dy=Y-goi,cs=Math.cos(e),sn=Math.sin(e);X=ox+dx*cs+dy*sn;Y=goi-dx*sn+dy*cs}
        const e=-d*w,dx=X-q.x,dy=Y-hong,cs=Math.cos(e),sn=Math.sin(e);
        // Da ở mép vùng chân đi theo một phần, không rách.
        a[i]=goc[i]+(q.x+dx*cs+dy*sn-goc[i])*em(w*3);a[i+1]=goc[i+1]+(hong-dx*sn+dy*cs-goc[i+1])*em(w*3)}
      p.needsUpdate=true}
  };
}
