// Động tác toàn thân sinh bằng công thức, mã N. Dùng được cho mọi vóc dáng, giữ quần áo đang mặc và đi qua khớp tay V14.
// Mỗi hàm nhận giây từ lúc bắt đầu, trả độ lệch so với dáng đứng. Hướng mặt là +x của tấm nhân vật, flip thì tự đảo.
// foot: độ cao đỉnh cổ so với đất · dx: quãng dời (đường kính đầu) · cao: nhấc cả người · lean: xoay quanh bàn chân.
import {em,daVuot} from './nhip14.js';
// xoay: quay người theo hướng đi · gap: chân có khớp gối thật · nen: độ cao mặt đứng mới (bậc thang).
const mix=(a,b,u)=>a+(b-a)*u,kep=x=>Math.min(1,Math.max(0,x));
const doan=(t,a,b)=>em((t-a)/(b-a)),nui=(t,a,b)=>t>a&&t<b?Math.sin(Math.PI*(t-a)/(b-a)):0;
const BUONG={L:[-.2,.7,.12],R:[.2,.7,-.12]};
const tay=(L,R,k)=>({L:BUONG.L.map((v,i)=>mix(v,L[i]??0,k)),R:BUONG.R.map((v,i)=>mix(v,R[i]??0,k))});

// Chân vướng lại, người đổ tới, hai bước dài đỡ, rồi đứng khựng.
function vap(t){
  const u=doan(t,.1,.95),nga=Math.sin(Math.PI*kep((t-.06)/.92)),dx=1.05*u;
  // Từng bàn chân đứng yên trên đất rồi mới nhấc: tính vị trí đất trước, trừ quãng thân đã đi.
  const R=mix(0,1.2,doan(t,.16,.44)),r2=mix(R,1.05,doan(t,.96,1.2)),L=mix(0,1.05,doan(t,.46,.82));
  const vung=nui(t,.08,1.1);
  return {dx,bend:.5*nga-.06*nui(t,.95,1.35),foot:2.68-.16*nga-.05*nui(t,.95,1.3),footL:L-dx,footR:r2-dx,
    liftL:.2*nui(t,.46,.82),liftR:.22*nui(t,.16,.44)+.05*nui(t,.96,1.2),
    arm:tay([-.62,-.28],[.74,-.12],vung),headRot:.1*nga-.05*nui(t,.9,1.3),
    expr:t>.1&&t<1.25?'surprised':null,xoay:doan(t,0,.22),gap:1};
}
// Bật ngửa: người ngả quanh gót, nhanh dần, chạm đất nảy nhẹ rồi nằm yên.
function ngaNgua(t){
  const u=kep((t-.12)/.62),roi=u*u*(.35+.65*u),nay=.07*nui(t,.74,.92)+.02*nui(t,.92,1.04);
  const lean=-(Math.PI/2)*roi+nay,nam=roi,vung=doan(t,.05,.3);
  // Nằm thì lưng tì đất, bàn chân sát đất, thân dày .4.
  return {lean,le:1.5*nam,cao:.47*nam,footL:-.13*nam,footR:-.1*nam,
    liftR:.3*nui(t,.2,.74),// Tay phía sàn khép dọc thân, tay kia văng lên rồi rơi xuống bụng.
    arm:tay(nam>.3?[mix(-.6,-.02,doan(t,.5,.72)),mix(-.45,.72,doan(t,.5,.72)),0]:[-.6,-.45],[mix(.62,.02,doan(t,.8,1.15)),mix(-.4,.5,doan(t,.8,1.15))],vung),
    headRot:.16*nui(t,.1,.72)-.07*nui(t,.74,.97),expr:t>.08?'surprised':null};
}
// Hai tay vung theo cung tròn quanh vai, không cắt ngang người. goc: 0 là buông xuôi, dương là ra trước rồi lên cao. buong: 1 là đứng yên.
const vungTay=(goc,r,buong=0)=>tay([r*Math.sin(goc),r*Math.cos(goc)],[r*Math.sin(goc+.14),r*Math.cos(goc+.14)],1-buong);
// Nhún, bật, bay theo trọng lực thật, chạm đất chùng gối.
const CAO=.62,BAY=2*Math.sqrt(2*CAO*.5/9.8);
function nhay(t){
  const T0=.3,s=t-T0,tren=s>0&&s<BAY,h=tren?4*CAO*(s/BAY)*(1-s/BAY):0,dap=s-BAY;
  const nhun=.42*doan(t,0,.2)*(1-doan(t,.22,T0))+(dap>0?.36*em(dap/.07)*(1-doan(dap,.09,.42)):0);
  const len=doan(t,.2,.42)*(1-doan(dap,-.06,.22)),co=tren?.2*Math.sin(Math.PI*s/BAY):0;
  return {cao:h,foot:2.68-nhun,liftL:co,liftR:co*.8,bay:tren,arm:vungTay(mix(mix(.1,-.85,t<.42?doan(t,.02,.18):0),2.3,len),.69,1-Math.min(1,doan(t,0,.18)*(1-doan(t,1.05,1.3)))),
    bend:.55*nhun+.06*co,headRot:-.1*nhun,footL:.5*co,footR:.7*co,expr:tren?'happy':null,xoay:doan(t,0,.18)*(1-doan(t,1.05,1.3)),gap:1};
}
// Ngồi thụp xuống, hai gối xòe ra, bàn chân thu vào bắt chéo, tay đặt lên gối: ngồi xếp bằng dưới đất.
function ngoiBet(t){
  const u=doan(t,.05,.8),cham=.04*nui(t,.78,1.02),l=doan(t,.5,.92),r=doan(t,.38,.8);
  return {foot:mix(2.68,1.76,u)-cham,footL:.4*l,footR:-.4*r,liftL:.09*nui(t,.5,.92)+.03*l,liftR:.09*nui(t,.38,.8),
    bend:.2*nui(t,.05,.75),arm:tay([-.36,.52,-.1],[.36,.52,.1],doan(t,.3,1)),headRot:.05*nui(t,.1,.8),
    huongL:l>.5?1:-1,huongR:r>.5?-1:1,goi:1};
}
const dungDay=t=>{const g=ngoiBet(Math.max(0,1.1-t*.85)),da=nui(t,0,.3);return {...g,bend:g.bend+.16*da+.12*nui(t,.3,1)}};
// Ghế quay chéo về phía mặt, mặt ghế cao .86 đường kính đầu (43 cm). Bàn chân đứng yên, mông lùi về ghế, gối gập ra trước.
function ngoiGhe(t){
  const u=doan(t,.15,1),x=.62*(1-u),cham=.035*nui(t,.96,1.2);
  return {dx:x,foot:mix(2.68,2.27,u)-cham,footL:.5*u+.0,footR:.44*u,bend:.42*nui(t,.1,1.05)+.02*u,
    arm:tay([.3,.5,-.1],[.34,.46,-.1],doan(t,.5,1.15)),headRot:.05*nui(t,.2,1),huong:[1,-.45],xoay:doan(t,0,.25),gap:1};
}
const roiGhe=t=>{const g=ngoiGhe(Math.max(0,1.2-t*.9));return {...g,bend:g.bend+.14*nui(t,.05,.7)}};
// Từ ngồi xếp bằng ngả lưng nằm xuống, có tay chống, chậm và êm.
function nam(t){
  const g=ngoiBet(9),u=doan(t,.15,1.5),d=doan(t,.45,1.55),tho=t>1.6?.012*Math.sin((t-1.6)*2.2):0;
  return {lean:-(Math.PI/2)*u,le:1.5*u,cao:(.41+tho)*u,foot:mix(g.foot,2.68,d),footL:mix(g.footL,-.12,d),footR:mix(g.footR,-.1,d),liftL:.03*(1-d),
    arm:{L:[mix(g.arm.L[0],-.05,u),mix(g.arm.L[1],.72,u),0],R:[mix(g.arm.R[0],-.12,u),mix(g.arm.R[1],.5,u),0]},
    headRot:.1*nui(t,.2,1.5),huongL:d>.5?-1:1,huongR:d>.5?1:-1,expr:t>1.5?'peaceful':null,nhamMat:t>1.55,goi:1};
}
// Nằm ngửa nhìn từ trên xuống: đang ngồi xếp bằng, ngả lưng ra sau, rồi mới duỗi chân. Phần ngả cả tấm người nằm ở api.khop14.nam.
export function namNgua(t){
  const u=doan(t,.35,1.35),l=doan(t,1.15,2.05),r=doan(t,1.3,2.2),v=(l+r)/2,g=ngoiBet(9),tho=t>2.2?.012*Math.sin((t-2.2)*2.1):0;
  const anim={footL:mix(g.footL,-.05,l),footR:mix(g.footR,.05,r),liftL:g.liftL*(1-l),liftR:0,huongL:l>.5?-1:1,huongR:r>.5?1:-1,bend:0,headRot:.05*nui(t,.3,1.4)+.06*doan(t,1.6,2.6)};
  if(t>2.3)anim.blink=true;
  return {nga:u,foot:mix(g.foot,2.68,v),anim,arm:{L:[mix(g.arm.L[0],-.2,u),mix(g.arm.L[1],.7,u),mix(g.arm.L[2]||0,-.05,u)],R:[mix(g.arm.R[0],-.24,u),mix(g.arm.R[1],.42+tho,u),mix(g.arm.R[2]||0,.2,u)]},expr:t>1.9?'peaceful':null};
}
// Nhảy từng bậc: chùng gối vung tay ra sau, bật, co chân qua mép bậc, chạm bậc chùng gối rồi lấy đà nhảy tiếp.
// bac: số bậc · rong, cao: kích thước mỗi bậc theo đường kính đầu (1 là 50 cm). Đứng giữa mặt sàn, mép bậc đầu cách rong/2.
const LAY=.36,VUOT=.34,G=19.6;
export const nhipBac=(cao=.36)=>{const len=Math.sqrt(2*(cao+VUOT)/G),bay=len+Math.sqrt(2*VUOT/G);return {len,bay,vong:LAY+bay}};
function nhayBac(t,{bac=3,rong=.7,cao=.36}={}){
  const {len,bay,vong}=nhipBac(cao),i=Math.min(bac,Math.floor(t/vong+1e-9)),s=t-i*vong,cuoi=i===bac,tren=!cuoi&&s>LAY,b=s-LAY;
  const da=cuoi?.4*Math.sin(Math.PI*kep(s/.55)**.6):.46*Math.sin(Math.PI*kep(s/LAY)**(i?.62:.9));
  const h=tren?(cao+VUOT)-.5*G*(b-len)**2:0,u=tren?b/bay:0,co=tren?Math.sin(Math.PI*u):0;
  // Tay: ra sau khi chùng, vung lên trước khi bật, hạ dần lúc rơi. i>0 thì tay đang ở phía trước từ cú trước.
  const T=[-.87,.65],P=[2.02,.7],H=[.95,.54],m2=(a,b,k)=>a.map((v,j)=>mix(v,b[j],k)),dau=i?H:[.06,.69]; // [góc, độ dài]
  const ta=tren?m2(P,H,doan(u,.35,1)):cuoi?m2(H,[.06,.69],doan(s,.1,.6)):s<LAY*.55?m2(dau,T,doan(s,0,LAY*.55)):m2(T,P,doan(s,LAY*.5,LAY));
  return {dx:rong*(i+(tren?u:0)),cao:cao*i+h,nen:cao*(i+(tren&&u>.5?1:0)),foot:2.68-da,footL:.03+.2*co,footR:-.03+.3*co,liftL:.34*co,liftR:.42*co,bay:tren,
    bend:.62*da+.16*co,arm:vungTay(ta[0],ta[1],1-doan(t,0,.2)),headRot:-.12*da,expr:cuoi&&s>.2?'happy':null,xoay:doan(t,0,.22),gap:1};
}
// Nhảy nhún liên tục: nhún lấy đà, bật, co chân lúc bay, chạm đất chùng gối rồi lấy đà nhảy tiếp. lan: số cú nhảy.
const NHUN=.36,BAYN=.42;export const NHIP_NHUN=NHUN+BAYN;
function nhayNhun(t,{lan=3}={}){
  const het=lan*NHIP_NHUN,i=t<het?t%NHIP_NHUN:0,s=t-het,bay=t<het&&i>NHUN,v=bay?(i-NHUN)/BAYN:0,h=4*v*(1-v);
  const nh=bay?0:s>=0?.8*Math.sin(Math.PI*kep(s/.5)**.7):Math.sin(Math.PI*i/NHUN)**.8;
  // Tay vung cùng nhịp với gối: ra sau lúc nhún, lên trước lúc bật.
  const g=.72-1.3*Math.cos(2*Math.PI*(Math.min(t,het)-NHUN*.5)/NHIP_NHUN),k=doan(t,0,.36)*(1-doan(s,0,.45)),q=doan(t,0,.14)*(1-doan(s,.15,.5)),vung=(e,g)=>[.6*Math.sin(g)+e*.03,.6*Math.cos(g),-.16*Math.cos(g),.16*Math.sin(g)];
  const ta=(b,v)=>v.map((x,j)=>mix(b[j]||0,x,k));
  return {cao:.4*h,foot:2.68-.46*nh,footL:-.03*q+.1*h,footR:.05*q+.14*h,liftL:.26*h,liftR:.2*h,bay,bend:.34*nh+.05*h,headRot:-.08*nh,
    arm:{L:ta(BUONG.L,vung(-1,g)),R:ta(BUONG.R,vung(1,g+.16))},expr:t>.1?'laugh':null,xoay:q,gap:1};
}
/** Bước chân cầu thang. p: đã qua mấy bậc, lẻ được · tu: bậc xuất phát, −1 là mặt đất · chieu: 1 lên, −1 xuống.
 * bacX(n), bacY(n): chỗ đặt chân và độ cao bậc n. Trả {than:[x,y], chan:{L:[x,y],R:[x,y]}}: chân trụ đứng trọn trên bậc, chân kia nhấc qua bậc kế. */
export function buocThang(p,{bacX,bacY,chieu=1,tu=-1}){
  const chan={},giua=(f,n)=>{const i=Math.floor(n);return mix(f(i),f(i+1),n-i)},n=tu+chieu*p;
  for(const [s,q] of [['L',0],['R',1]]){
    const c=(p+.5-q)/2,m=Math.floor(c),f=c-m,n1=tu+chieu*(q+2*m),n2=n1+chieu*2;
    chan[s]=[mix(bacX(n1),bacX(n2),doan(f,.5,1)),mix(bacY(n1),bacY(n2),chieu>0?doan(f,.5,.7):doan(f,.66,1))+.1*Math.sin(Math.PI*Math.min(1,Math.max(0,(f-.5)*2)))];
  }
  return {than:[giua(bacX,n),giua(bacY,n)],chan};
}
/** Thang đều bậc: chân thang ở x0,y0, mỗi bậc tiến rong (âm là đi sang trái) và cao thêm cao, có bac bậc. */
export const thangDeu=({x0,y0=0,rong,cao,bac})=>({bacX:n=>x0+rong*(n+.5),bacY:n=>y0+cao*Math.min(bac,Math.max(0,n+1))});
const ngoiDay=t=>({...nam(Math.max(0,1.7-t*1.15)),nhamMat:t<.2});
export const DAI_N={N01:1.4,N02:1.4,N03:1.35,N04:1.2,N05:1.4,N06:1.3,N07:1.4,N08:4,N09:1.6,N10:3*nhipBac().vong+.7,N11:3*NHIP_NHUN+.6};
const ham={N01:vap,N02:ngaNgua,N03:nhay,N04:ngoiBet,N05:dungDay,N06:ngoiGhe,N07:roiGhe,N08:nam,N09:ngoiDay,N10:nhayBac,N11:nhayNhun};
/** Mốc chạm (giây) để đặt tiếng động. */
export const MOC_N={N01:[[.44,'step'],[.82,'step']],N02:[[.74,'body_fall']],N03:[[.3,'jump'],[.3+BAY,'land']],N04:[[.85,'sit']],N05:[[.2,'cloth']],N06:[[.97,'sit']],N07:[[.25,'cloth']],N08:[[.5,'cloth']],N09:[[.3,'cloth']],N10:[0,1,2].flatMap(i=>[[i*nhipBac().vong+LAY,'jump'],[(i+1)*nhipBac().vong,'land']]),N11:[0,1,2].flatMap(i=>[[i*NHIP_NHUN+NHUN,'jump'],[(i+1)*NHIP_NHUN,'land']])};
export function dongTac(code,t,v={}){
  if(!Object.hasOwn(ham,code))throw Error('Không có động tác '+code);
  const dai=code==='N10'?(v.bac||3)*nhipBac(v.cao).vong+.7:code==='N11'?(v.lan||3)*NHIP_NHUN+.6:DAI_N[code];
  return ham[code](Math.min(Math.max(0,t),dai),v);
}
export {daVuot};
