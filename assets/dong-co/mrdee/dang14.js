// Dáng dùng chung cho tập có "dang14":1, rút từ tập 23: ngồi bậc thấp, hạ người ngồi rồi xỏ giày, leo thang, chống hông.
// Gọi trong perform10 qua api.khop14. Điểm trong cảnh tính bằng mét, mat 1 là nhìn sang phải máy, −1 là sang trái.
import {UNIT} from '../dong-co.js';
import {onCardV9} from '../v9.js';
import {nguoi,gapGoi,haNguoi,sm,tr} from './khop14.js';
import {hongX} from './ong14.js';
export {buocThang,thangDeu} from './dong-tac14.js';
const {sin,PI,min,max}=Math;
const DUNG={L:[-.18,.68,.06],R:[.18,.68,-.06]},HONG={L:[.02,.56,-.3,0],R:[-.02,.56,.3,0]};
export function caiDang(api){
  const K=api.khop14,buong=st=>{st.pose={...st.pose,armL:[...DUNG.L],armR:[...DUNG.R]}};
  /** Chống hông: bàn tay ở cạp quần, khuỷu đưa ra ngoài. ben: 'L', 'R' hay 'LR'. k 0→1: đưa tay lên. */
  K.chongHong=({st},{ben='L',k=1}={})=>{
    st.pose={...st.pose};
    for(const s of ben){const a=st.pose['arm'+s]||DUNG[s];st.pose['arm'+s]=HONG[s].map((v,i)=>tr(a[i]||0,v,k));delete st.anim['hand'+s]}
  };
  /** Ngồi bậc thấp. bac: [x, mặt bậc, z] chỗ mông, z nằm trước mép bậc khoảng 10 cm để khối bậc không che chân · san: mặt đặt bàn chân · duoi: chân duỗi ra trước bao xa.
   * k 0→1: từ đứng tại chỗ đặt chân lùi mông xuống bậc · ky 0→1: cúi tay chạm giày, u là nhịp hai tay thay nhau. Mặc định hai tay đặt trên gối. */
  K.ngoiBac=(ctx,{bac,san=0,mat=1,duoi=.36,k=1,ky=0,nga=.06,xoay=1,u=.5,tay=true})=>{
    const {id,st}=ctx,{mesh,spec}=api.actors.get(id),co=mesh.scale.x,a=st.anim,[x,y,z]=bac,cx=x+mat*duoi*co,h=nguoi(spec).hong;
    K.ngoi(ctx,{yen:[tr(cx-mat*.03,x,k),tr(san-(h+.06)*UNIT*mesh.scale.y,y,k),z],chan:[cx+mat*.03*co,san,z],chanXa:[cx+mat*(.03+.1*k)*co,san,z-.07*k],
      mat,goi:[1,-.5],nga:nga*k+.36*ky+.32*sin(PI*k)*(1-ky),xoay,giau:'khong',nam:false});
    st.ngoi14=k;st.chan14={L:[cx+mat*.03*co,san,z],R:[cx+mat*(.03+.1*k)*co,san,z-.07*k]};
    if(k<.02)return buong(st);
    if(tay)for(const s of ['L','R']){const g=a['gap'+s];a['hand'+s]=[g[0]*.8+.02,g[1]*.86+h-.1,k*(1-ky)*.999]}
    if(ky>0)for(const [s,e] of [['L',-1],['R',1]]){
      const g=a['hand'+s]||[0,0,0],v=onCardV9(api.camera,[st.x,st.y,st.z],[cx+mat*(.03+e*.03)*co,san+(.17+.035*(e>0?u:1-u))*co,z+.06]),q=g[2]?ky:1;
      a['hand'+s]=[tr(g[0],mat*v.x/co,q),tr(g[1],-v.y/co,q),max(g[2],ky)];
    }
  };
  /** Hạ người ngồi bậc, mất nửa giây. t: giây từ lúc bắt đầu · dung: chỗ đang đứng, có thì bước hai bước ngắn tới trước bậc trong nửa giây đầu · qua: cao bậu cửa phải bước qua.
   * xo: xỏ giày sau khi ngồi, trả về true từ lúc giày lọt vào chân. giay {ten,mau}: đôi đang xỏ · tat: màu tất lúc chưa xỏ. Đôi để dưới đất thì tập tự ẩn khi hàm trả true. */
  K.haXuong=(ctx,{t,bac,san=0,mat=1,dung,qua=0,xo=false,giay={},tat='#e9e4da'})=>{
    const {id,st}=ctx,a=st.anim,co=api.actors.get(id).mesh.scale.x,B=dung?.5:0,s=t-B,XO=.75,daXo=xo&&s>=XO;
    if(xo){if(daXo){if(giay.ten)a.giay=giay.ten;if(giay.mau)a.shoes=giay.mau}else{a.tat=true;a.shoes=tat}}
    if(s<0){
      const k=sm(t,0,B),u=min(1,max(0,t/.55));
      st.x=tr(dung[0],bac[0]+mat*.28*co,k);st.y=tr(dung[1],san,k)+qua*sin(PI*k);st.z=tr(dung[2],bac[2],k);
      a.liftL=(a.liftL||0)+.2*sin(PI*min(1,u*2));a.liftR=(a.liftR||0)+.2*sin(PI*max(0,u*2-1));
      a.footL=(a.footL||0)-.1*sin(PI*u);a.footR=(a.footR||0)+.1*sin(PI*u);st.dongTac14='ngoi';buong(st);return false;
    }
    const k=sm(s,0,.48),ky=xo?sm(s,.45,.8)*(1-sm(s,1.45,1.8)):0;
    K.ngoiBac(ctx,{bac,san,mat,k,ky,xoay:.02+.98*sm(s,-.05,.2),duoi:.28+.08*k+(xo?.11*sm(s,XO-.3,XO):0),u:.5+.5*sin(t*6.5)});
    return daXo;
  };
  /** Leo thang. chan lấy từ buocThang. Đặt st.x, st.z trước, hàm lo độ cao, gối và bàn chân nằm đúng mặt bậc. */
  K.leo=({id,st},{chan,than,mat=1,xoay=1})=>{
    const {mesh,spec}=api.actors.get(id),co=mesh.scale.x,a=st.anim;
    if(than)st.x=than[0];
    const y=than?than[1]:st.y||0,thap=min(chan.L[1],chan.R[1],y);
    a.xoay=xoay;st.flip=mat<0;st.y=st.groundY=thap;st.foot=(st.foot??spec.foot??2.68)+(y-thap)/UNIT/co;
    const h=hongX(nguoi(spec,st.foot,xoay).w,xoay)+.02;
    for(const [s,e] of [['L',1],['R',-1]]){
      const v=onCardV9(api.camera,[st.x,st.y,st.z],[...chan[s],st.z]);
      a['foot'+s]=mat*v.x/co+e*h;a['lift'+s]=max(v.y,(chan[s][1]+.006-st.y)/UNIT)/co;
    }
    st.foot-=haNguoi(spec,{foot:st.foot,anim:a}); // bậc cao thì chùng người, chân không bị kéo dài
    Object.assign(a,gapGoi(spec,{foot:st.foot,anim:a}));st.dongTac14='thang';
    st.chan14={L:[...chan.L,st.z],R:[...chan.R,st.z]};
  };
}
