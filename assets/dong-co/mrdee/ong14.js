// Ống vải theo xương: ống quần và tay áo trượt dọc đúng đường cong của chân tay, giữ bề dày, không gãy ở gối và khuỷu.
// Chỉ dùng cho tập có khop14. Đơn vị: đường kính đầu. Xương là đường bậc hai giống character.js vẽ.
const kep=(x,a=0,b=1)=>Math.min(b,Math.max(a,x));
export const em=x=>{x=kep(x);return x*x*(3-2*x)};
const N=48;
export function xuong(a,b,c){
  const diem=t=>[(1-t)**2*a[0]+2*t*(1-t)*b[0]+t*t*c[0],(1-t)**2*a[1]+2*t*(1-t)*b[1]+t*t*c[1]];
  const dai=[0];let p=a,xoe=0;
  for(let i=1;i<=N;i++){const q=diem(i/N);dai.push(dai[i-1]+Math.hypot(q[0]-p[0],q[1]-p[1]));p=q}
  const L=dai[N]||1e-6,d2=[2*(a[0]-2*b[0]+c[0]),2*(a[1]-2*b[1]+c[1])];
  /** Điểm cách gốc s theo chiều dài thật của xương. s ngoài khoảng thì kéo thẳng. */
  function tai(s){
    let i=1;while(i<N&&dai[i]<s)i++;
    const t=kep((i-1+(s-dai[i-1])/((dai[i]-dai[i-1])||1e-9))/N);
    const p=diem(t),dx=2*((1-t)*(b[0]-a[0])+t*(c[0]-b[0])),dy=2*((1-t)*(b[1]-a[1])+t*(c[1]-b[1])),l=Math.hypot(dx,dy)||1e-6;
    const u=[dx/l,dy/l],n=[u[1],-u[0]],du=s<0?s:s>L?s-L:0;
    // Độ cong có dấu theo n: dương là lòng gập nằm phía +n.
    return {p:[p[0]+u[0]*du,p[1]+u[1]*du],u,n,cong:du?0:(d2[0]*n[0]+d2[1]*n[1])/(l*l)};
  }
  for(let i=0;i<=8;i++)xoe=Math.max(xoe,Math.abs(Math.atan2(tai(L*i/8).u[0],tai(L*i/8).u[1])));
  return {L,tai,xoe};
}
/** Xương có khớp: đoạn thẳng, bo ở khớp b, đoạn thẳng. Cùng cách vẽ với A.gapL trong character.js. */
export function xuongGap(a,b,c,bo=.27){
  const a1=Math.hypot(a[0]-b[0],a[1]-b[1])||1e-6,a2=Math.hypot(c[0]-b[0],c[1]-b[1])||1e-6,r1=Math.min(bo,.45*a1)/a1,r2=Math.min(bo,.45*a2)/a2;
  const m=[b[0]+(a[0]-b[0])*r1,b[1]+(a[1]-b[1])*r1],n=[b[0]+(c[0]-b[0])*r2,b[1]+(c[1]-b[1])*r2],g=(p,q)=>[(p[0]+q[0])/2,(p[1]+q[1])/2];
  const d=[xuong(a,g(a,m),m),xuong(m,b,n),xuong(n,g(n,c),c)],L=d[0].L+d[1].L+d[2].L;
  return {L,gap:true,xoe:Math.max(...d.map(x=>x.xoe)),tai:s=>s<d[0].L?d[0].tai(s):s<d[0].L+d[1].L?d[1].tai(s-d[0].L):d[2].tai(s-d[0].L-d[1].L)};
}
/** Chỗ khuỷu tính từ vai. Tập bật dang14 thì [cx,cy] do khopTay đặt sẵn là độ lệch của khuỷu so với điểm giữa. Cùng cách với khuyuTay 2 trong character.js. */
export const khuyuDiem=([x,y,cx=0,cy=0])=>[x/2+cx,y/2+cy];
/** Xương cánh tay từ vai S tới bàn tay S+[dx,dy]. Tập bật dang14 thì có khuỷu, tập khác giữ đường cong bậc hai. */
export function xuongTay(spec,[x,y],[dx,dy],cx=0,cy=0){
  if(!spec.dang14?.khuyuTay)return xuong([x,y],[x+dx/2+cx,y+dy/2+cy],[x+dx,y+dy]);
  const e=khuyuDiem([dx,dy,cx,cy]),g=xuongGap([x,y],[x+e[0],y+e[1]],[x+dx,y+dy],.1);
  // Độ cong lấy trung bình quanh khuỷu, nên mép vải trong lòng gập không gãy bậc.
  const tai=s=>{const q=g.tai(s),a=g.tai(Math.max(0,s-.07)).u,b=g.tai(Math.min(g.L,s+.07)).u;q.cong=s<0||s>g.L?0:((b[0]-a[0])*q.n[0]+(b[1]-a[1])*q.n[1])/.14;return q};
  return {...g,tai};
}
/** Lệch ngang x khỏi xương. Lòng gập thì vải dồn lại chứ không cắt qua nhau. */
export function lech(q,x){
  const k=q.cong*Math.sign(x);
  if(k<=0)return x;
  const han=.92/k;return Math.sign(x)*han*Math.tanh(Math.abs(x)/han);
}
export const ong=(x,s,r)=>{const q=x.tai(s),d=lech(q,r);return [q.p[0]+q.n[0]*d,q.p[1]+q.n[1]*d]};

/** Xương chân trong hệ hông (gốc là khớp gập eo, đã bỏ gập thân). rong: tầm hông, cao: foot-bot+.12. */
// Người xoay theo hướng đi (anim.xoay 0→1). Cùng công thức với character.js. w: bề ngang thân đã hẹp lại. side −1 là bên gần máy.
// x tới 1 là ba phần tư, tới 2 là gần nghiêng hẳn.
const mot=x=>kep(x||0),them=x=>kep((x||0)-1);
export const beNgang=x=>(1-.1*mot(x))*(1-.1*them(x));
// Ống quần khi quay ngang dày hơn, để hai chân chồng nhau không bị mảnh.
export const dayChan=x=>1+.2*mot(x);
export const hongX=(w,x)=>Math.min(w*.25,.2)*(1-.5*mot(x))*(1-.6*them(x));
export const vaiX=(side,w,x)=>w*(side*.4+mot(x)*(side<0?.16:-.1))*(1-.6*them(x));
export const thuTu=x=>x?[1,-1]:[-1,1];
export function xuongChan(side,hip,knee,step,lift,cao,goi=0,gap){
  const x0=side*hip,y1=cao-.004-lift;
  if(gap)return xuongGap([x0,.04],gap,[x0+side*.02+step,y1]);
  return xuong([x0,.04],[x0-knee*2.5,(.04+y1)/2+goi],[x0+side*.02+step,y1]);
}
/** Mức chuyển từ cách cắt đứng cũ sang ống theo xương: chân gần thẳng đứng thì giữ nguyên dáng đã duyệt. */
export const muc=x=>x.gap?1:em((x.xoe-.3)/.35);

/** Vẽ một ống phẳng theo xương bằng các khoanh ngắn, nên giữ đủ túi, chỉ, vân vải của mẫu cũ.
 * phang: ma trận mẫu cũ [a,b,c,d,e,f] (tọa độ mẫu ra hệ hông). tam: x của xương trong mẫu. y0..y1: khoảng ống.
 * vien: các điểm viền của mẫu. Viền uốn trơn làm khuôn cắt nên mép không răng cưa. san: mặt đất trong hệ hông. */
export function uon(c,x,w,phang,{tam:tam0,giua=tam0,co,y0,y1,ti,vien,mau,muc:net,san},ve){
  const tran=m=>{
    // giua: người xoay ngang thì xương chạy giữa ống, từ cạp xuống chuyển dần.
    const tam=tam0+(giua-tam0)*em((m-y0)/.22),q=x.tai(Math.max(0,(m-y0)*ti)),k=em((m-y0)/.2),g=Math.atan2(q.n[1],q.n[0])*k;
    const hep=1+((lech(q,.17)-lech(q,-.17))/.34-1)*k,cs=Math.cos(g),sn=Math.sin(g),sx=co*hep;
    // Đi qua (tam, m) tại điểm xương, trục y của mẫu chạy dọc xương.
    const A=[cs*sx,sn*sx,-sn*ti,cs*ti,0,0];
    A[4]=q.p[0]-A[0]*tam-A[2]*m;A[5]=q.p[1]-A[1]*tam-A[3]*m;
    return phang.map((v,j)=>v+(A[j]-v)*w);
  };
  const khuon=new Path2D();
  vien.forEach(([u,v],i)=>{const M=tran(Math.max(y0,v));khuon[i?'lineTo':'moveTo'](M[0]*u+M[2]*v+M[4],Math.min(san,M[1]*u+M[3]*v+M[5]))});
  khuon.closePath();
  c.save();c.fillStyle=mau;c.fill(khuon);c.clip(khuon);
  const n=26,buoc=(y1-y0+.06)/n;
  for(let i=0;i<n;i++){
    const a=y0+i*buoc;
    c.save();c.transform(...tran(a+buoc/2));
    c.beginPath();c.rect(-1,i?a-.02:-1,2.4,i?buoc+.04:1+a+buoc+.02);c.clip();ve();c.restore();
  }
  c.restore();
  c.lineJoin='round';c.lineWidth=.014;c.strokeStyle=net;c.stroke(khuon);
}
