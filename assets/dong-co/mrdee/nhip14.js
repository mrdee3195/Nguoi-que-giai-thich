// Nhịp diễn và vật lý đơn giản cho tập V14. Hàm thuần theo thời gian: tua, cắt, xuất lại đều ra cùng kết quả.
const kep=(x,a=0,b=1)=>Math.min(b,Math.max(a,x));
export const em=x=>{x=kep(x);return x*x*(3-2*x)};
/** 0→1 có lấy đà ngược rồi vượt đích và lắng. da, vuot là tỉ lệ quãng đường (0,05–0,15). */
export function daVuot(u,{da=.08,vuot=.09}={}){
  u=kep(u);
  if(u<.2)return -da*em(u/.2);
  if(u<.62)return -da+(1+da+vuot)*em((u-.2)/.42);
  const x=(u-.62)/.38;
  return 1+vuot*Math.cos(x*Math.PI*1.5)*(1-em(x));
}
/** Lấy giá trị trễ n khung: đầu, thân, tay lệch nhau 1–2 khung, phản ứng sau nguyên nhân 1–3 khung. */
export const tre=(fn,t,n=2)=>fn(Math.max(0,t-n/30));
/** Vật nặng: khởi động chậm, dừng chậm, càng nặng càng lì. nang 0–1. */
export const nang=(u,m=.6)=>{u=kep(u);const p=1+2*kep(m);return u**p/(u**p+(1-u)**p)};
/** Rơi tự do rồi nảy. s: giây từ lúc buông, cao: mét so với chỗ đáp. Trả {y, nay, yen}. */
export function roi(s,{cao,v0=0,g=9.8,nay=.32,lan=2}){
  if(s<=0)return {y:cao,nay:0,yen:false};
  const T=(v0+Math.sqrt(v0*v0+2*g*cao))/g;
  if(s<T)return {y:cao+v0*s-g*s*s/2,nay:0,yen:false};
  let v=(g*T-v0)*nay,q=s-T;
  for(let i=1;i<=lan;i++,v*=nay){
    const d=2*v/g;
    if(q<d)return {y:v*q-g*q*q/2,nay:i,yen:false};
    q-=d;
  }
  return {y:0,nay:lan,yen:true};
}
/** Các lúc chạm đất [giây sau khi buông, độ mạnh 0–1] để đặt tiếng động. */
export function mocRoi({cao,v0=0,g=9.8,nay=.32,lan=2}){
  const T=(v0+Math.sqrt(v0*v0+2*g*cao))/g,ra=[[T,1]];
  let v=(g*T-v0)*nay,t=T;
  for(let i=0;i<lan;i++,v*=nay){t+=2*v/g;ra.push([t,nay**(i+1)])}
  return ra;
}
/** Ném theo cung từ điểm này tới điểm kia trong T giây. */
export function nem(s,tu,den,T,g=9.8){
  const u=kep(s/T),t=u*T,v=(den[1]-tu[1])/T+g*T/2;
  return [tu[0]+(den[0]-tu[0])*u,tu[1]+v*t-g*t*t/2,tu[2]+(den[2]-tu[2])*u];
}
/** Chồng đồ đung đưa: món trên dựa món dưới, càng cao càng nghiêng và trễ. Trả [{x,y,goc}] tính từ chân chồng. */
export function chong(day,t,{lac=.03,nhip=2.2,muc=1}={}){
  let x=0,y=0;
  return day.map((d,i)=>{
    const goc=lac*muc*i*Math.sin((t-.04*i)*nhip),ra={x,y,goc};
    x-=Math.sin(goc)*d;y+=Math.cos(goc)*d;return ra;
  });
}
/** Chồng đồ đổ: món trên cùng đi trước và văng xa nhất, một phần ba dưới đáy đứng lại. Mỗi món có chỗ đáp riêng nên không xuyên nhau.
 * day: bề dày từng món từ dưới lên. rong: bề ngang món to nhất. huong: +1 đổ về +x. Trả {x, y (đáy món), goc, yen}. */
export function doChong(day,s,{huong=1,t0=0,nhip=2.2,lac=.03,rong=.3,nay=.2}={}){
  const n=day.length,giu=Math.floor(n/3),luc=chong(day,t0,{lac,nhip}),cot=Math.ceil((n-giu)/2);
  const ra=luc.map(p=>({...p,yen:true}));let xongDuoi=0;
  if(s>0)for(let i=0;i<giu;i++)ra[i].goc=luc[i].goc*Math.exp(-s*4);
  for(let j=0;j<n-giu;j++){
    const i=n-1-j,p=luc[i],tren=j%2,c=cot-Math.floor(j/2),tx=huong*rong*1.12*c,ty=tren?day[i+1]:0;
    const roiCao=Math.max(.02,p.y-ty),v0=.5,T=(v0+Math.sqrt(v0*v0+19.6*roiCao))/9.8;
    const tre=Math.max(j*.05,tren?xongDuoi-T+.05:0),q=s-tre;xongDuoi=tre+T;
    if(q<=0)continue;
    const u=Math.min(1,q/T),r=roi(q,{cao:roiCao,v0,nay:tren?nay*.5:nay});
    ra[i]={x:p.x+(tx-p.x)*u,y:ty+r.y,goc:p.goc+(-huong*Math.PI-p.goc)*u,yen:r.yen};
  }
  return ra;
}
