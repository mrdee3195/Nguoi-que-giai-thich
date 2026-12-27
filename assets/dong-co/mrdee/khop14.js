// Khớp tay V14: tay không giãn, có khuỷu, với không tới thì nghiêng người, nắm tay đè lên vật, và nhật ký cho máy soi.
// Chỉ chạy khi kế hoạch tập có "khop14":1. v10.js gọi api.cuoi10 ở bước cuối cùng trước khi vẽ,
// nên mọi cách diễn (dien.js, arms14, vật V9, action14) đều đi qua đây. Đơn vị: đường kính đầu.
// Tệp này chỉ tính toán, chạy được cả trong node. Phần nối vào cảnh 3D ở khop14-canh.js.

import {xuong,beNgang,hongX,vaiX,khuyuDiem} from './ong14.js';
const UNIT=.5;              // mét cho một đường kính đầu, giống dong-co.js
export const DAI=.74;       // tay buông tự nhiên
export const TAM_VOI=1.02;  // vươn hết cỡ, ngưỡng đã duyệt ở tập 22
// Bộ nút dáng cho tập có "dang14":1.
export const DANG14={cuonMin:1.6,khuyuTay:2,dauDui:.3,giayThang:true};
const NGHIENG=.24;          // rad, nghiêng thêm tối đa để với
const rong={thin:.6,normal:.8,fat:1.2},day={thin:1.48,normal:1.41,fat:1.45};
const kep=(x,a,b)=>Math.min(b,Math.max(a,x));
const em=x=>{x=kep(x,0,1);return x*x*(3-2*x)};
export const sm=(t,a,b)=>em((t-a)/((b-a)||1e-6)),tr=(a,b,k)=>a+(b-a)*k;
const xoay=([x,y],a)=>[x*Math.cos(a)-y*Math.sin(a),x*Math.sin(a)+y*Math.cos(a)];

// Chiều dài cung parabol có dây d và điểm điều khiển lệch q khỏi giữa dây.
export function cung(d,q){
  const h=Math.abs(q)/2;
  if(h<1e-5)return d;
  if(d<1e-5)return 2*h;
  return .5*Math.hypot(d,4*h)+d*d/(8*h)*Math.asinh(4*h/d);
}
// Độ lệch cần có để cung dài đúng L.
export function gap(d,L){
  if(L<=d)return 0;
  let a=0,b=2*L;
  for(let i=0;i<26;i++){const m=(a+b)/2;if(cung(d,m)<L)a=m;else b=m}
  return (a+b)/2;
}
export function nguoi(spec,foot,xoayNguoi=0){
  const f=foot||spec.foot||2.68,kieu=spec.build||'normal';
  const w=(spec.bodyW||rong[kieu])*beNgang(xoayNguoi),hong=-f+(spec.bodyBot||day[kieu])-.12;
  return {foot:f,hong,w,vai:s=>[vaiX(s,w,xoayNguoi),-f+.66]};
}
// Khuỷu rơi xuống và ra ngoài (lệch 26 độ so với phương đứng). Dây tay trùng hướng đó thì khuỷu quay về phía máy nên nhìn gần thẳng.
// Tay càng sát vai, dây tay càng dễ quay nhanh, nên khuỷu bớt bám theo dây và giữ hẳn hướng rơi tự nhiên.
function khuyu(dx,dy,d,s,q,ep,x=0){
  // Người xoay ngang thì cả hai khuỷu chĩa về sau lưng.
  const u=[dx/d,dy/d],n=[-u[1],u[0]],r=[(s+(-1-s)*Math.min(1,x))*.438,.899];
  if(ep){const h=Math.sign(n[0]*ep||1);return [n[0]*h,n[1]*h]}
  const doc=kep(2.4*d/Math.max(q,.01),1,4.5),h=kep((n[0]*r[0]+n[1]*r[1])*doc,-1,1),v=(u[0]*r[0]+u[1]*r[1])*(1-em(d/.4));
  return [n[0]*h+u[0]*v,n[1]*h+u[1]*v];
}
// Khuỷu của tập bật dang14: hai đoạn .37 như khớp thật. Khuỷu trĩu xuống, ra ngoài và một phần về phía máy, nên tay quay ngang qua hướng trĩu thì khuỷu quay dần chứ không lật bên.
// Tay sát vai thì khuỷu giữ hẳn hướng trĩu, không quay theo bàn tay. Trả độ lệch của khuỷu so với điểm giữa vai và bàn tay.
function khuyuThat(dx,dy,d,s,ep,x=0){
  const u=[dx/d,dy/d],n=[-u[1],u[0]],l=Math.min(1,x),r=[(s+(-1-s)*l)*.438,.899],h=Math.sqrt(Math.max(0,.1369-d*d/4));
  if(ep){const k=Math.sign(n[0]*ep||1)*h;return [n[0]*k,n[1]*k]}
  const a=n[0]*r[0]+n[1]*r[1],b=u[0]*r[0]+u[1]*r[1],xa=em(d/.4),k=h*(a+(a/Math.hypot(a,.2)-a)*xa),v=h*b*(1-xa);
  return [n[0]*k+u[0]*v,n[1]*k+u[1]*v];
}
/** Trả {pose, anim, tin}. Không sửa đối tượng đưa vào. chiChan: chỉ chặn chiều dài, dùng cho tay áo thụng. */
export function khopTay(spec,o,{chiChan=false}={}){
  const goc=spec.pose||{},pose={...o.pose},anim={...o.anim},{hong,vai}=nguoi(spec,o.foot,o.anim?.xoay);
  const lean=pose.lean??goc.lean??0,bend0=(pose.bend??goc.bend??0)+(anim.bend||0);
  const canh=[[-1,'L'],[1,'R']].map(([s,k])=>{
    const a=pose['arm'+k]||goc['arm'+k]||[s*.2,.7,-s*.12],g=anim['hand'+k];
    // Đích đo từ chân, chưa kể người nghiêng cả thân.
    return {s,k,a,S:vai(s),g:g&&g[2]>0?[xoay([g[0],g[1]],-lean),kep(g[2],0,1)]:null};
  });
  const toi=(p,bend)=>{const [x,y]=xoay([p[0],p[1]-hong],-bend);return [x,y+hong]};
  let them=0;
  if(!chiChan)for(const c of canh)if(c.g){
    const q=toi(c.g[0],bend0),dx=q[0]-c.S[0],dy=q[1]-c.S[1],d=Math.hypot(dx,dy);
    if(d>TAM_VOI)them+=(d-TAM_VOI)/.63*(dx/d)*em(c.g[1]);
  }
  them=kep(them,-NGHIENG,NGHIENG);
  if(them)anim.bend=(anim.bend||0)+them;
  const bend=bend0+them,tin={};
  for(const {s,k,a,S,g} of canh){
    let dx=a[0],dy=a[1],hut=0;
    if(g){const q=toi(g[0],bend);dx+=(q[0]-S[0]-dx)*g[1];dy+=(q[1]-S[1]-dy)*g[1]}
    let d=Math.hypot(dx,dy)||1e-4;
    if(d>TAM_VOI){const m=TAM_VOI/d;if(g&&g[1]>.6)hut=d-TAM_VOI;dx*=m;dy*=m;d=TAM_VOI}
    let c=[a[2]??0,a[3]??0];
    const that=!chiChan&&spec.dang14?.khuyuTay;
    if(that)c=khuyuThat(dx,dy,d,s,anim.khuyu?.[k],anim.xoay);
    else if(!chiChan){
      const w=em((DAI/d-1.02)/.1);
      if(w){
        const q=Math.min(.62,gap(d,DAI)),n=khuyu(dx,dy,d,s,q,anim.khuyu?.[k],anim.xoay);
        c=c.map((v,i)=>v+(n[i]*q-v)*w);
      }
    }
    pose['arm'+k]=[dx,dy,...c];
    delete anim['hand'+k];
    const e=that?khuyuDiem([dx,dy,...c]):[dx/2+c[0]/2,dy/2+c[1]/2];
    const ra=p=>xoay((([x,y])=>[x,y+hong])(xoay([p[0],p[1]-hong],bend)),lean);
    tin[k]={dai:d,hut,cham:!!g&&g[1]>.6,k:g?.[1]||0,tay:ra([S[0]+dx,S[1]+dy]),khuyu:ra([S[0]+e[0],S[1]+e[1]])};
  }
  // Xoay ngang thì đầu gối luôn gập về phía mặt, đùi và ống chân giữ nguyên chiều dài.
  if(!chiChan&&anim.xoay&&!anim.gapL&&!anim.gapR)Object.assign(anim,gapGoi(spec,{foot:o.foot,anim}));
  return {pose,anim,tin};
}
/** Tay đánh nhịp khi đi, khuỷu gập ra sau. lech: bàn chân cùng bên đang ở trước (+) hay sau (−) người. gapTay: rad ở khuỷu. */
export function tayDanh(lech,gapTay=.55,bien=1.15){
  const g=kep(-bien*lech,-.75,.75),t=g+gapTay*(.75+.5*kep(g,-.4,.6));
  return [.37*(Math.sin(g)+Math.sin(t)),.37*(Math.cos(g)+Math.cos(t)),0];
}
/** Phải hạ người bao nhiêu để cả hai chân chạm chỗ đặt mà không bị kéo dài. */
export function haNguoi(spec,{foot,anim}){
  const bot=spec.bodyBot||day[spec.build||'normal'],dai=(spec.foot||2.68)-bot+.079;let c=0;
  for(const [s,k] of [[-1,'L'],[1,'R']])c=Math.max(c,foot-bot+.076-(anim['lift'+k]||0)-Math.sqrt(Math.max(.1,dai*dai-((anim['foot'+k]||0)+s*.02)**2)));
  return Math.min(c,.4);
}
/** Chỗ hai đầu gối khi chân có khớp thật. huong: phía gối chĩa ra. Trả {gapL,gapR} trong hệ hông eo, y dương là xuống. */
export function gapGoi(spec,o,huong=[1,-.2]){
  const a=o.anim||{},{foot,w}=nguoi(spec,o.foot,a.xoay),bot=spec.bodyBot||day[spec.build||'normal'],hip=hongX(w,a.xoay),dai=(spec.foot||2.68)-bot+.079,ra={};
  for(const [s,k] of [[-1,'L'],[1,'R']]){
    const x0=s*hip,x1=x0+s*.02+(a['foot'+k]??0),y1=foot-bot+.116-(a['lift'+k]||0),dx=x1-x0,dy=y1-.04,d=Math.hypot(dx,dy)||1e-4;
    const h=Math.sqrt(Math.max(0,dai*dai-d*d))/2*Math.min(1,a.xoay||1),n=[dy/d,-dx/d],q=n[0]*huong[0]+n[1]*huong[1]<0?-h:h;
    ra['gap'+k]=[(x0+x1)/2+n[0]*q,(.04+y1)/2+n[1]*q];
  }
  return ra;
}
/** Đặt chân cho động tác N theo khai báo của nó: gap là khớp gối thật, goi là chân cong mềm (ngồi xếp bằng, nhảy nhìn thẳng). */
export function datChan(spec,{foot,anim,pose},q){
  if(q.gap)Object.assign(anim,gapGoi(spec,{foot,anim},q.huong));
  else if(q.goi){const g=khopChan(spec,{foot,anim},q.huong);pose.legL=g.legL;pose.legR=g.legR;anim.goiL=g.goiL;anim.goiR=g.goiR}
}
/** Chân gập gối giữ đúng chiều dài khi hạ người (động tác N). Trả {legL,legR,goiL,goiR}.
 * len 0→1: gối từ xòe ngang hai bên chuyển sang co lên phía trên. len=[x,y]: hướng gối cho cả hai chân, y âm là lên. */
export function khopChan(spec,o,len=0){
  const {foot}=nguoi(spec,o.foot),kieu=spec.build||'normal',w=spec.bodyW||rong[kieu],bot=spec.bodyBot||day[kieu];
  const dai=(spec.foot||2.68)-bot+.08,hx=Math.min(w*.25,.2),a=o.anim||{},ra={};
  for(const [s,k] of [[-1,'L'],[1,'R']]){
    const x=s*.02+(a['foot'+k]??0),y=foot-bot+.076-(a['lift'+k]||0),d=Math.hypot(x,y);
    let [vx,vy]=Array.isArray(len)?len:[s*(1-len)+.12*len,-len];const l=Math.hypot(vx,vy)||1;vx/=l;vy/=l;
    let q0=0,q1=1.5;
    if(d<dai)for(let i=0;i<20;i++){const q=(q0+q1)/2;if(xuong([0,0],[x/2+vx*q,y/2+vy*q],[x,y]).L<dai)q0=q;else q1=q}
    const q=q0*em((dai/d-1.004)/.05);
    // Điểm điều khiển trong character.js là hông − leg·2,5 theo phương ngang, giữa chân + goi theo phương đứng.
    ra['leg'+k]=-(x/2+vx*q)/2.5;ra['goi'+k]=vy*q;
  }
  return ra;
}

const TEN={L:'trái',R:'phải'};
/** So từng khung với khung trước. khung: [{f, shot, vai: nhật ký}] theo thứ tự.
 * Mục có nhac:true chỉ để nhắc: chân lệch nhẹ lúc đang bước. Các mục khác là lỗi phải sửa. */
export function timLoi(khung){
  const ra=new Map();
  const ghi=(q,id,loai,so,nguong,them)=>{
    if(!(so>nguong))return;
    const key=[q.shot,id,loai].join('|'),d=ra.get(key)||{shot:q.shot,id,loai,tu:q.f,so:0,n:0,...them};
    if(so>d.so){d.so=so;d.f=q.f}d.den=q.f;d.n++;ra.set(key,d);
  };
  let truoc;
  for(const q of khung){
    const lien=truoc&&truoc.shot===q.shot&&truoc.f===q.f-1?truoc:null;
    for(const [id,v] of Object.entries(q.vai)){
      const c=lien?.vai[id];
      for(const k of ['L','R']){
        const x=v[k],y=c?.[k],ch=v.chan[k],cc=c?.chan[k];
        ghi(q,id,'tay '+TEN[k]+' hụt vật (m)',x.hut*UNIT*v.co,.04);
        ghi(q,id,'chân '+TEN[k]+' lún đất',-ch.nhac,.02);
        if(!v.dongTac)ghi(q,id,'chân '+TEN[k]+' giãn',ch.dai,1.75);
        // Vai vừa đổi chiều thì hình lật gương, tay đổi chỗ là đúng.
        if(y&&v.huong===c.huong){
          const tay=Math.hypot(x.tay[0]-y.tay[0],x.tay[1]-y.tay[1]),kh=Math.hypot(x.khuyu[0]-y.khuyu[0],x.khuyu[1]-y.khuyu[1]);
          ghi(q,id,'tay '+TEN[k]+' nhảy chỗ',tay,v.dongTac?.9:.5);
          ghi(q,id,'khuỷu '+TEN[k]+' giật',kh>tay*2.2+.05?kh:0,.13);
        }
        if(cc&&!v.truot&&!c.truot&&ch.nhac<.01&&cc.nhac<.01)
          ghi(q,id,'chân '+TEN[k]+' trượt (m mỗi khung)',Math.hypot(ch.x-cc.x,ch.z-cc.z),.02,{nhac:true});
      }
      if(c&&!v.truot&&!c.truot){
        // Cả người dời chỗ mà hai chân không hề bước: trôi như trên băng.
        const dung=['L','R'].every(k=>Math.abs(v.chan[k].buoc-c.chan[k].buoc)+Math.abs(v.chan[k].nhac-c.chan[k].nhac)<.003);
        if(dung)ghi(q,id,'người trôi mà chân không bước (m mỗi khung)',Math.min(...['L','R'].map(k=>Math.hypot(v.chan[k].x-c.chan[k].x,v.chan[k].z-c.chan[k].z))),.012,{toiThieu:6});
      }
      if(!v.bay&&!v.dongTac)ghi(q,id,'hai chân hở đất',Math.min(v.chan.L.nhac,v.chan.R.nhac),.06);
    }
    truoc=q;
  }
  return [...ra.values()].filter(d=>d.n>=(d.toiThieu||1)).sort((a,b)=>a.f-b.f);
}
export const dong=l=>`${l.shot} · ${l.id} · ${l.loai} ${l.so.toFixed(2)} lúc ${(l.f/30).toFixed(2)}s (khung ${l.tu}–${l.den}, ${l.n} khung)`;
