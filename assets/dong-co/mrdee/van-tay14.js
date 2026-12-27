// Vân tay lệnh vẽ. nguon14.mjs tiêm tệp này vào trang trước mọi mã khác, chỉ khi so nguồn cũ với nguồn mới.
// Mỗi buffer, texture, chương trình, canvas mang một mã theo nội dung. Mỗi lệnh vẽ trộn mã của mọi thứ nó đọc
// vào mã của mặt nó vẽ lên. Mã của canvas ra vì vậy là mã của cả chuỗi lệnh làm nên khung.
// bo=true bỏ hẳn khâu vẽ, chỉ băm. Lệnh nào tệp này không hiểu thì báo la(), người gọi phải dựng lại cảnh.
(()=>{
const F=new Float64Array(1),U=new Uint32Array(F.buffer),I=Math.imul;
function fin(a,b){
 a=I(a^a>>>16,2246822507)^I(b^b>>>13,3266489909);b=I(b^b>>>16,2246822507)^I(a^a>>>13,3266489909);
 return 4294967296*(2097151&b)+(a>>>0);
}
const mix=(x,y)=>{
 F[0]=x;const p=U[0],q=U[1];F[0]=y;let a=0xdeadbeef,b=0x41c6ce57;
 for(const w of [p,q,U[0],U[1]]){a=I(a^w,2654435761);a=a<<13|a>>>19;b=I(b^w,1597334677);b=b<<17|b>>>15}
 return fin(a,b);
};
const chuoi=new Map();
function str(s){
 let v=chuoi.get(s);if(v!==undefined)return v;
 let a=0xdeadbeef,b=0x41c6ce57;
 for(let i=0;i<s.length;i++){const c=s.charCodeAt(i);a=I(a^c,2654435761);b=I(b^c,1597334677)}
 v=fin(a,b);if(chuoi.size>2e5)chuoi.clear();chuoi.set(s,v);return v;
}
function bytes(v,o=0,n){
 const by=v.BYTES_PER_ELEMENT||1,buf=v.buffer||v,st=(v.byteOffset||0)+o*by,len=n==null?v.byteLength-o*by:n*by;
 let a=0x9e3779b9^len,b=0x7f4a7c15^len,i=st;
 const an=w=>{a=I(a^w,2654435761);a=a<<13|a>>>19;b=I(b^w,1597334677);b=b<<17|b>>>15};
 if(st%4===0){const w=new Uint32Array(buf,st,len>>2);for(let k=0;k<w.length;k++)an(w[k]);i=st+(len&~3)}
 if(i<st+len){const c=new Uint8Array(buf,i,st+len-i);for(let k=0;k<c.length;k++)an(c[k])}
 return fin(a,b);
}
const O=new WeakMap(),MAN=[];let la=null;
const lạ=n=>{la??=n};
// muoi: mã của dong-co.js, do nguon14.mjs đặt. Bù cho phần tính điểm ảnh bị bỏ qua khi bo=true.
const G=window.__vanTay14={bo:false,muoi:0,lan:0,la(){if(MAN.some(gl=>gl.isContextLost()))lạ('mất ngữ cảnh card hình');return la}};

// ---------- Canvas 2D ----------
const C2=CanvasRenderingContext2D.prototype,HC=HTMLCanvasElement.prototype,goc={};
for(const k of Object.getOwnPropertyNames(C2))goc[k]=Object.getOwnPropertyDescriptor(C2,k);
const TRANG_THAI=Object.keys(goc).filter(k=>goc[k].set&&goc[k].get);
// h: mã nội dung. cat: đang có vùng cắt. ngan: ngăn save(). duong: đường nét đang mở. treo: đường nét còn sót từ trước lệnh xoá.
const trang=c=>{let r=O.get(c);if(!r)O.set(c,r={h:1,cat:false,ngan:[],duong:0,treo:0});return r};
const glOf=new WeakMap(),layCtx=HC.getContext,diem=new WeakMap();
function anh(s){
 if(s instanceof HTMLCanvasElement)return mix(glOf.get(s)?.man.h??trang(s).h,mix(s.width,s.height));
 if(s instanceof ImageData)return mix(bytes(s.data),s.width);
 if(s instanceof HTMLImageElement||s instanceof ImageBitmap){
  let r=diem.get(s);
  if(!r||s.src&&r.src!==s.src){
   const w=s.naturalWidth||s.width,H=s.naturalHeight||s.height,c=document.createElement('canvas');c.width=w;c.height=H;
   if(!w||!H)lạ('ảnh chưa nạp');
   else{const x=layCtx.call(c,'2d',{willReadFrequently:true});goc.drawImage.value.call(x,s,0,0);r={h:mix(bytes(goc.getImageData.value.call(x,0,0,w,H).data),w),src:s.src}}
   c.width=c.height=0;diem.set(s,r??={h:0});
  }
  return r.h;
 }
 lạ('nguồn ảnh '+Object.prototype.toString.call(s));return 0;
}
function gt(x){
 if(typeof x==='number')return x;
 if(typeof x==='string')return str(x);
 if(x===true)return 1.5;if(x===false)return 2.5;if(x==null)return 3.5;
 if(ArrayBuffer.isView(x)||x instanceof ArrayBuffer)return bytes(x);
 if(Array.isArray(x)){let h=5;for(const v of x)h=mix(h,gt(v));return h}
 if(x instanceof Path2D||x instanceof CanvasGradient||x instanceof CanvasPattern)return O.get(x)?.h??(lạ('đối tượng 2D'),0);
 if(x instanceof DOMMatrix)return bytes(x.toFloat64Array());
 if(Object.getPrototypeOf(x)===Object.prototype){let h=6;for(const k of Object.keys(x))h=mix(mix(h,str(k)),gt(x[k]));return h}
 return anh(x);
}
const fold=(h,a)=>{for(let i=0;i<a.length;i++)h=mix(h,gt(a[i]));return h};
function trangThai(x){
 let h=9;for(const k of TRANG_THAI)h=mix(h,gt(goc[k].get.call(x)));
 return mix(mix(h,gt(goc.getLineDash.value.call(x))),bytes(goc.getTransform.value.call(x).toFloat64Array()));
}
const VE=new Set(['fill','stroke','fillRect','strokeRect','drawImage','fillText','strokeText']);
const DUONG=new Set(['closePath','moveTo','lineTo','arc','arcTo','ellipse','rect','roundRect','bezierCurveTo','quadraticCurveTo']);
const HOI=new Set(['measureText','getTransform','getLineDash','getContextAttributes','isContextLost','createImageData']);
const TAO=new Set(['createLinearGradient','createRadialGradient','createConicGradient','createPattern']);
for(const [k,d] of Object.entries(goc)){
 if(k==='constructor'||k==='canvas'||HOI.has(k))continue;
 const f=d.value,id=str(k);
 if(d.set)Object.defineProperty(C2,k,{...d,set(v){const r=trang(this.canvas);r.h=mix(mix(r.h,id),gt(v));d.set.call(this,v)}});
 else if(typeof f!=='function')continue;
 else if(TAO.has(k))C2[k]=function(...a){const o=f.apply(this,a);if(o)O.set(o,{h:fold(id,a)});return o};
 else if(k==='getImageData')C2[k]=function(x,y,w,h,...a){
  // Khi bỏ khâu vẽ, điểm ảnh không có thật. Chỉ tha đúng một hàm: bản đồ pháp tuyến là hàm thuần của ảnh nguồn.
  if(!G.bo)return f.call(this,x,y,w,h,...a);
  if(!/updateSilhouetteNormal/.test(new Error().stack))lạ('đọc điểm ảnh sau khi nạp');
  G.tuAnh=mix(mix(G.muoi,trang(this.canvas).h),fold(2,[x,y,w,h]));return new ImageData(Math.abs(w),Math.abs(h));
 };
 else if(k==='putImageData')C2[k]=function(...a){
  const r=trang(this.canvas),d0=a[0],kin=a.length===3&&!a[1]&&!a[2]&&d0.width>=this.canvas.width&&d0.height>=this.canvas.height;
  r.h=mix(fold(mix(kin?1:r.h,id),a),G.tuAnh||0);G.tuAnh=0;if(!G.bo)f.apply(this,a);
 };
 else if(k==='clearRect')C2[k]=function(x,y,w,h){
  const r=trang(this.canvas),c=this.canvas,t=goc.getTransform.value.call(this);
  // Xoá trọn trang thì ảnh cũ hết ảnh hưởng. Chỉ tính là trọn khi không còn vùng cắt và không nằm trong save().
  const kin=!t.b&&!t.c&&t.a>0&&t.d>0&&!r.cat&&!r.ngan.length&&t.a*x+t.e<=0&&t.d*y+t.f<=0&&t.a*(x+w)+t.e>=c.width&&t.d*(y+h)+t.f>=c.height;
  if(kin){r.h=mix(mix(id,trangThai(this)),mix(c.width,c.height));r.treo=r.duong}else r.h=fold(mix(r.h,id),[x,y,w,h]);
  if(!G.bo)f.call(this,x,y,w,h);
 };
 else C2[k]=function(...a){
  if(G.bo&&/^isPointIn/.test(k))lạ(k);
  const r=trang(this.canvas),net=DUONG.has(k)||k==='clip'||(k==='fill'||k==='stroke')&&!(a[0] instanceof Path2D);
  if(k==='beginPath')r.duong=r.treo=0;
  else if(net&&r.treo){r.h=mix(r.h,r.treo);r.treo=0}
  if(DUONG.has(k))r.duong=fold(mix(mix(r.duong,id),bytes(goc.getTransform.value.call(this).toFloat64Array())),a);
  if(k==='clip')r.cat=true;else if(k==='save')r.ngan.push(r.cat);else if(k==='restore'&&r.ngan.length)r.cat=r.ngan.pop();
  else if(k==='reset')Object.assign(r,{cat:false,ngan:[],duong:0,treo:0});
  r.h=fold(mix(r.h,id),a);
  if(!G.bo||!VE.has(k)&&!DUONG.has(k)&&k!=='beginPath'&&k!=='clip')return f.apply(this,a);
 };
}
for(const k of ['width','height']){
 const d=Object.getOwnPropertyDescriptor(HC,k);
 Object.defineProperty(HC,k,{...d,set(v){
  d.set.call(this,v);const g=glOf.get(this);if(g)g.man.h=mix(1,mix(this.width,this.height));
  const r=O.get(this);if(r)Object.assign(r,{h:mix(1,mix(this.width,this.height)),cat:false,ngan:[],duong:0,treo:0});
 }});
}
HC.setAttribute=function(k,v){if(/^(width|height)$/i.test(k))this[k.toLowerCase()]=v;else Element.prototype.setAttribute.call(this,k,v)};
{
 const P=window.Path2D,pp=P.prototype;
 window.Path2D=new Proxy(P,{construct(t,a){const o=new t(...a);O.set(o,{h:fold(11,a)});return o}});
 for(const k of Object.getOwnPropertyNames(pp)){
  const f=pp[k];if(k==='constructor'||typeof f!=='function')continue;
  pp[k]=function(...a){const r=O.get(this);if(r)r.h=fold(mix(r.h,str(k)),a);return f.apply(this,a)};
 }
 const g=CanvasGradient.prototype.addColorStop,s=CanvasPattern.prototype.setTransform;
 CanvasGradient.prototype.addColorStop=function(o,c){const r=O.get(this);if(r)r.h=mix(mix(r.h,o),str(c));return g.call(this,o,c)};
 CanvasPattern.prototype.setTransform=function(...a){const r=O.get(this);if(r)r.h=fold(mix(r.h,12),a);return s.apply(this,a)};
}
delete window.OffscreenCanvas; // three quay về canvas thường, đã được ghi

// ---------- WebGL2 ----------
HC.getContext=function(k,...a){
 const x=layCtx.call(this,k,...a);
 if(x&&!/^2d$/.test(k)&&!glOf.has(this)){
  if(!(x instanceof WebGL2RenderingContext))lạ('ngữ cảnh '+k);
  const r={gl:x,man:{h:1},manSau:false,fb:null,rfb:null,vao:null,ab:null,prog:null,rb:null,unit:0,tex:[],st:new Map(),sh:0,sd:true,cc:0,cd:1,cs:0,ps:new Map(),px:0,buf:{},vp:null,sau:0};
  r.vao0=r.vao={a:new Map(),el:null};ctxs.set(x,r);glOf.set(this,r);MAN.push(x);
 }
 return x;
};
const W=WebGL2RenderingContext.prototype,ctxs=new WeakMap();
const rec=(o,mk)=>{let r=O.get(o);if(!r)O.set(o,r=mk());return r};
const texR=t=>rec(t,()=>({lv:new Map(),p:new Map(),gen:0,h:0,d:true,size:new Map(),lan:0})),bufR=b=>rec(b,()=>({h:0,n:0}));
const progR=p=>rec(p,()=>({sh:[],h:0,u:new Map(),kieu:new Map(),sam:new Map(),tat:new Set(),attr:null,d:true,uh:0,kiem:false,phu:false,ten:null,guongCu:false}));
const fbR=f=>rec(f,()=>({at:new Map()})),rbR=b=>rec(b,()=>({h:0}));
function texH(t){
 if(!t)return 0;const r=texR(t);
 if(r.d){let h=r.gen;for(const m of [r.lv,r.p])for(const [k,v] of [...m].sort((a,b)=>a[0]-b[0]))h=mix(mix(h,k),v);r.h=h;r.d=false}
 return r.h;
}
const doiTex=(t,k,v)=>{const r=texR(t);r.lan=G.lan;r.lv.set(k,v);r.d=true};
const matCube=t=>t>=0x8515&&t<=0x851A,bound=(r,t)=>r.tex[r.unit]?.get(matCube(t)?0x8513:t),key=(t,lv,z=0)=>(matCube(t)?t-0x8515:0)*1e6+lv*1e4+z;
const bufOf=(r,t)=>bufR(t===0x8892?r.ab:t===0x8893?r.vao.el:r.buf[t]);
// Các mặt đang gắn vào khung vẽ: [điểm gắn, đọc mã, ghi mã]
function dich(fb,man){
 if(!fb)return [[0,()=>man.h,v=>{man.h=v}]];
 return [...fbR(fb).at].map(([a,q])=>q.rb?[a,()=>rbR(q.rb).h,v=>{rbR(q.rb).h=v}]:[a,()=>texR(q.t).lv.get(q.k)??0,v=>doiTex(q.t,q.k,v)]);
}
const laMau=n=>n===0||n>=0x8CE0&&n<0x8D00;
const set=(r,k,v)=>{r.st.set(k,v);r.sd=true},bat=(r,c)=>r.st.get('en'+c)===1;
function sta(r){
 if(r.sd){let h=13;for(const [k,v] of [...r.st].sort((a,b)=>a[0]<b[0]?-1:1))h=mix(mix(h,str(k)),v);r.sh=h;r.sd=false}
 return r.sh;
}
function vaoH(v,at){
 let h=14;
 for(let i=0;i<16;i++){const a=v.a.get(i);if(a?.on&&(!at||at.has(i)))h=mix(mix(h,i),mix(a.h,mix(a.div||0,a.b?bufR(a.b).h:0)))}
 return v.el?mix(h,bufR(v.el).h):h;
}
const SAM={0x8B5E:0xDE1,0x8B60:0x8513,0x8B5F:0x806F,0x8B62:0xDE1,0x8DC1:0x8C1A,0x8DC4:0x8C1A,0x8DC5:0x8513,0x8DCA:0xDE1,0x8DD2:0xDE1,0x8DCF:0x8C1A,0x8DD7:0x8C1A,0x8DCB:0x806F,0x8DD3:0x806F};
// Đèn điểm và đèn rọi đang tắt (màu bằng 0) thì vị trí, tầm xa không vào hình. Đèn nắng thì vẫn vào vì tô nhân vật dùng hướng nắng.
const DEN=/^((?:point|spot)Lights\[\d+\])\.(?!color)/;
function chuongTrinh(r){
 const p=progR(r.prog);
 if(!p.kiem){p.kiem=true;if(!r.gl.getProgramParameter(r.prog,0x8B82))lạ('chương trình hỏng')}
 // dep14 chỉ bỏ vẽ ảnh phản chiếu khi không có mặt gương nào trong khung hình. Ảnh cũ còn gắn đó không lên hình.
 const g=p.sam.get('mirrorMap');
 if(g){const t=r.tex[g[0][0]]?.get(g[1]),cu=!t||texR(t).lan!==G.lan;if(cu!==p.guongCu){p.guongCu=cu;p.d=true}}
 if(p.d){
  if(p.ten?.length!==p.u.size)p.ten=[...p.u.keys()].sort().map(k=>{const q=k.match(DEN);return [k,str(k),q&&q[1]+'.color']});
  let u=15;for(const [k,n,c] of p.ten)if(!(c&&p.tat.has(c)||p.guongCu&&k==='mirrorMatrix'))u=mix(mix(u,n),p.u.get(k));
  p.uh=u;p.d=false;
 }
 let h=mix(p.h,p.uh);
 for(const [n,[units,tg]] of p.sam)for(const u of units)h=mix(h,g&&p.guongCu&&n==='mirrorMap'?41:texH(r.tex[u]?.get(tg)));
 return h;
}
function veLenh(r,id,a){
 if(!r.prog)return lạ('vẽ khi chưa có chương trình');
 const p=progR(r.prog),h=mix(mix(mix(fold(id,a),chuongTrinh(r)),vaoH(r.vao,p.attr)),sta(r)),D=dich(r.fb,r.man),kin=phuKin(r,id,a,p);
 let b=16;if(!kin)for(const [n,g] of D)b=mix(mix(b,n),g());
 sauPhang(r,kin);b=mix(b,h);for(const [n,,s] of D)s(mix(b,n));
}
// Tam giác phủ kín của khâu hậu kỳ thay toàn bộ ảnh cũ, nên ảnh cũ của mặt đích không còn là đầu vào.
const TAM=bytes(new Float32Array([-1,3,0,-1,-1,0,3,-1,0])),DU=fold(str('colorMask'),[true,true,true,true]);
const PHU=/gl_Position=(projectionMatrix\*modelViewMatrix\*vec4\(position,1\.0?\)|vec4\(position(\.xy,[\d.]+)?,1\.0?\));/;
const SAU=new WeakSet(); // mặt chiều sâu đang phẳng: mới cấp, vừa xoá, hoặc chỉ mới nhận tam giác phủ kín
function phuKin(r,id,a,p){
 if(id!==33||a[0]!==4||a[1]!==0||a[2]!==3||!p.phu||bat(r,0xBE2)||bat(r,0xC11)||bat(r,0xB90)||(r.st.get('colorMask')??DU)!==DU)return false;
 const v=r.vp,sau=bat(r,0xB71);
 if(!v||v[0]||v[1]||sau&&r.sau!==0x203&&r.sau!==0x207||![...r.vao.a.values()].some(x=>x.on&&x.b&&bufR(x.b).h===mix(19,TAM)))return false;
 if(!r.fb)return !sau||r.manSau;
 for(const [n,q] of fbR(r.fb).at){
  if(q.t){const z=texR(q.t).size.get(0),l=Math.floor(q.k%1e6/1e4);if(!z||v[2]<z[0]>>l||v[3]<z[1]>>l)return false}
  if(!laMau(n)&&sau&&!SAU.has(q.rb||q.t))return false;
 }
 return true;
}
const sauPhang=(r,ok)=>{if(!r.fb){r.manSau=ok;return}for(const [n,q] of fbR(r.fb).at)if(!laMau(n))ok?SAU.add(q.rb||q.t):SAU.delete(q.rb||q.t)};
const ganTex=(r,t,a,x,k)=>{const f=fbR(t===0x8CA8?r.rfb:r.fb);if(x)f.at.set(a,{t:x,k});else f.at.delete(a)};
const attr=(r,i,v)=>r.vao.a.set(i,{...r.vao.a.get(i),...v});
const chep=(r,b)=>{for(const [n,g] of dich(r.rfb,r.man))b=mix(mix(b,n),g());return b};
// Hàm có xử lý riêng. Trả về true thì không gọi lệnh thật.
const H={
 shaderSource(r,s,t){const g=t.replace(/\s/g,'');rec(s,()=>({})).h=str(t);O.get(s).phu=/gl_Position/.test(g)?PHU.test(g):!/\bdiscard\b/.test(t)},
 attachShader(r,p,s){progR(p).sh.push(s)},
 linkProgram(r,p){const q=progR(p);q.h=17;for(const s of q.sh)q.h=mix(q.h,O.get(s)?.h||0);q.phu=q.sh.length===2&&q.sh.every(s=>O.get(s)?.phu);q.u.clear();q.sam.clear();q.d=true;q.kiem=false},
 bindAttribLocation(r,p,i,n){const q=progR(p);q.h=mix(q.h,mix(i,str(n)))},
 useProgram(r,p){r.prog=p},activeTexture(r,u){r.unit=u-0x84C0},bindTexture(r,t,x){(r.tex[r.unit]??=new Map()).set(t,x)},
 bindBuffer(r,t,b){if(t===0x8892)r.ab=b;else if(t===0x8893)r.vao.el=b;else r.buf[t]=b},
 bufferData(r,t,d,u,o,n){const q=bufOf(r,t);if(typeof d==='number'){q.h=mix(18,d);q.n=d}else if(d){q.h=mix(19,bytes(d,o||0,n||undefined));q.n=n?n*d.BYTES_PER_ELEMENT:d.byteLength}return true},
 bufferSubData(r,t,off,d,o,n){const q=bufOf(r,t),h=bytes(d,o||0,n||undefined),by=d.BYTES_PER_ELEMENT||1,len=n?n*by:d.byteLength-(o||0)*by;q.h=off===0&&len>=q.n?mix(19,h):mix(mix(q.h,off),h);return true},
 bindVertexArray(r,v){r.vao=v?rec(v,()=>({a:new Map(),el:null})):r.vao0},
 vertexAttribPointer(r,i,...a){attr(r,i,{b:r.ab,h:fold(20,a)})},vertexAttribIPointer(r,i,...a){attr(r,i,{b:r.ab,h:fold(21,a)})},
 enableVertexAttribArray(r,i){attr(r,i,{on:true})},disableVertexAttribArray(r,i){attr(r,i,{on:false})},vertexAttribDivisor(r,i,div){attr(r,i,{div})},
 bindFramebuffer(r,t,f){if(t!==0x8CA8)r.fb=f;if(t!==0x8CA9)r.rfb=f},
 framebufferTexture2D(r,t,a,tt,x,l){ganTex(r,t,a,x,key(tt,l))},framebufferTextureLayer(r,t,a,x,l,z){ganTex(r,t,a,x,key(0,l,z))},
 framebufferRenderbuffer(r,t,a,_,rb){const f=fbR(t===0x8CA8?r.rfb:r.fb);if(rb)f.at.set(a,{rb});else f.at.delete(a)},
 bindRenderbuffer(r,_,rb){r.rb=rb},renderbufferStorage(r,...a){rbR(r.rb).h=fold(22,a);SAU.add(r.rb)},renderbufferStorageMultisample(r,...a){rbR(r.rb).h=fold(23,a)},
 texParameteri(r,t,p,v){const q=texR(bound(r,t));q.p.set(p,v);q.d=true},texParameterf(r,t,p,v){const q=texR(bound(r,t));q.p.set(p,v);q.d=true},
 texStorage2D(r,t,n,f,w,h){const q=texR(bound(r,t));q.lv.clear();q.gen=fold(24,[n,f,w,h]);q.size.set(0,[w,h]);q.d=true},
 texStorage3D(r,t,...a){const q=texR(bound(r,t));q.lv.clear();q.gen=fold(25,a);q.d=true},
 texImage2D(r,t,l,f,...a){
  const x=bound(r,t),px=mix(r.px,f);
  if(a.length<=3){const [fm,ty,s]=a;texR(x).size.set(l,[s.naturalWidth||s.width,s.naturalHeight||s.height]);doiTex(x,key(t,l),mix(mix(px,mix(fm,ty)),gt(s)));return true}
  const [w,h,,fm,ty,d,o]=a;if(typeof d==='number')lạ('PBO');
  texR(x).size.set(l,[w,h]);doiTex(x,key(t,l),fold(px,[w,h,fm,ty,ArrayBuffer.isView(d)?bytes(d,o||0):gt(d)]));return !!d;
 },
 texSubImage2D(r,t,l,x0,y0,...a){
  const x=bound(r,t),k=key(t,l);let h,w,H0;
  if(a.length<=3){const [fm,ty,s]=a;w=s.naturalWidth||s.width;H0=s.naturalHeight||s.height;h=mix(mix(r.px,mix(fm,ty)),gt(s))}
  else{const [ww,hh,fm,ty,d,o]=a;if(typeof d==='number')lạ('PBO');w=ww;H0=hh;h=mix(mix(r.px,mix(fm,ty)),ArrayBuffer.isView(d)?bytes(d,o||0):gt(d))}
  const z=texR(x).size.get(0),kin=z&&!x0&&!y0&&w>=Math.max(1,z[0]>>l)&&H0>=Math.max(1,z[1]>>l);
  doiTex(x,k,kin?mix(26,h):fold(texR(x).lv.get(k)||0,[x0,y0,w,H0,h]));return true;
 },
 texImage3D(r,t,l,...a){doiTex(bound(r,t),key(0,l),fold(r.px,a));return true},
 texSubImage3D(r,t,l,...a){const x=bound(r,t),k=key(0,l);doiTex(x,k,fold(mix(texR(x).lv.get(k)||0,r.px),a));return true},
 compressedTexImage2D(r,t,l,...a){doiTex(bound(r,t),key(t,l),fold(27,a));return true},
 compressedTexSubImage2D(r,t,l,...a){const x=bound(r,t),k=key(t,l);doiTex(x,k,fold(texR(x).lv.get(k)||0,a));return true},
 generateMipmap(r,t){const q=texR(bound(r,t));for(const k of [...q.lv.keys()])if(Math.floor(k%1e6/1e4))q.lv.delete(k);q.p.set(-1,1);q.d=true;return true},
 copyTexSubImage2D(r,t,l,...a){const x=bound(r,t),k=key(t,l);doiTex(x,k,fold(mix(texR(x).lv.get(k)||0,chep(r,28)),a));return true},
 blitFramebuffer(r,...a){const b=fold(chep(r,29),a);for(const [n,g,s] of dich(r.fb,r.man))if(a[8]&(laMau(n)?0x4000:0x500))s(mix(mix(b,n),bat(r,0xC11)?mix(g(),sta(r)):0));return true},
 invalidateFramebuffer(){return true},
 clearColor(r,...a){r.cc=fold(30,a)},clearDepth(r,d){r.cd=d},clearStencil(r,s){r.cs=s},
 clear(r,mask){
  const cat=bat(r,0xC11),du=(r.st.get('colorMask')??DU)===DU;
  if(mask&0x100&&r.cd===1&&!cat)sauPhang(r,true);
  for(const [n,g,s] of dich(r.fb,r.man)){
   const mau=laMau(n);if(!(mask&(mau?0x4000:0x500)))continue;
   const v=mau?mix(31,r.cc):mix(mix(32,r.cd),mix(r.cs,mask&0x500));
   s(!cat&&(!mau||du)?mix(v,n):mix(mix(g(),v),sta(r)));
  }
  return true;
 },
 drawArrays(r,...a){veLenh(r,33,a);return true},drawElements(r,...a){veLenh(r,34,a);return true},
 drawArraysInstanced(r,...a){veLenh(r,35,a);return true},drawElementsInstanced(r,...a){veLenh(r,36,a);return true},drawRangeElements(r,...a){veLenh(r,37,a);return true},
 enable(r,c){set(r,'en'+c,1)},disable(r,c){set(r,'en'+c,0)},
 pixelStorei(r,p,v){r.ps.set(p,v);let h=38;for(const [k,x] of [...r.ps].sort((a,b)=>a[0]-b[0]))h=mix(mix(h,k),gt(x));r.px=h},
 drawBuffers(r,a){set(r,'db',gt(a))},readBuffer(){},
 readPixels(){lạ('readPixels')},getBufferSubData(){lạ('getBufferSubData')},
};
const TT=new Set(['blendColor','blendEquation','blendEquationSeparate','blendFunc','blendFuncSeparate','colorMask','cullFace','depthFunc','depthMask','depthRange','frontFace','hint','lineWidth','polygonOffset','sampleCoverage','scissor','viewport','stencilFunc','stencilFuncSeparate','stencilMask','stencilMaskSeparate','stencilOp','stencilOpSeparate']);
const VAN_GOI=new Set(['shaderSource','attachShader','linkProgram','bindAttribLocation']); // vẫn dựng chương trình thật để lấy danh sách uniform
const HOI_GL=/^(get|is|create|delete|check|compile|validate|detach|flush|finish|fence|clientWait|waitSync|makeXR|constructor|drawingBuffer)/;
for(const k of Object.getOwnPropertyNames(W)){
 const f=Object.getOwnPropertyDescriptor(W,k).value,id=str(k);if(typeof f!=='function')continue;
 if(k==='getUniformLocation')W[k]=function(p,n){const l=f.call(this,p,n);if(l)O.set(l,{p,n});return l};
 else if(k==='getActiveUniform')W[k]=function(p,i){const a=f.call(this,p,i);if(a){const q=progR(p);q.kieu.set(a.name,a.type);if(SAM[a.type]&&!q.sam.has(a.name))q.sam.set(a.name,[[0],SAM[a.type]])}return a};
 else if(k==='getAttribLocation')W[k]=function(p,n){const l=f.call(this,p,n);if(l>=0)(progR(p).attr??=new Set()).add(l);return l};
 else if(k==='getExtension')W[k]=function(n){return /multi_draw|multiview/i.test(n)?null:f.call(this,n)};
 else if(Object.hasOwn(H,k))W[k]=function(...a){if(H[k](ctxs.get(this),...a)!==true&&(!G.bo||VAN_GOI.has(k)))return f.apply(this,a)};
 else if(HOI_GL.test(k))continue;
 else if(/^uniform(Matrix)?\d/.test(k))W[k]=function(l,...a){
  if(!l)return;
  const {p,n}=O.get(l),q=progR(p),t=q.kieu.get(n);
  if(SAM[t])q.sam.set(n,[typeof a[0]==='number'?[a[0]]:[...a[0]],SAM[t]]);
  else{
   if(/Lights\[\d+\]\.color$/.test(n)){const v=a.length>1?a:a[0];v[0]===0&&v[1]===0&&v[2]===0?q.tat.add(n):q.tat.delete(n)}
   q.u.set(n,fold(id,a));q.d=true;
  }
  if(!G.bo)return f.call(this,l,...a);
 };
 else if(TT.has(k))W[k]=function(...a){const r=ctxs.get(this);if(k==='viewport')r.vp=a;if(k==='depthFunc')r.sau=a[0];set(r,k,fold(id,a));if(!G.bo)return f.apply(this,a)};
 else W[k]=function(...a){lạ('gl.'+k);return f.apply(this,a)};
}
G.quen=c=>{trang(c).h=1;G.lan++}; // khung mới vẽ đè kín canvas ra
G.ma=c=>trang(c).h;

// Ngẫu nhiên có hạt cố định. SSAO có dãy riêng để thêm một vật không làm đổi hạt nhiễu của lớp này.
const day=s=>()=>{s|=0;s=s+0x6D2B79F5|0;let t=I(s^s>>>15,1|s);t=t+I(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296};
const chung=day(1),ssao=day(2);Math.random=()=>/SSAOPass/.test(new Error().stack)?ssao():chung();
})();
