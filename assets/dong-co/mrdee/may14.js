// Đồ nghề may quần áo riêng cho từng tập, gom từ cast.js của tập 20 đến 23. Tệp thường, nạp trước cast.js, sau character.js.
//   const {may,quan,vay,hoa,tron,coTronLen,mu,ton,MUC}=window.May14;
//   may('an',{kieu:'Áo thun xanh, quần dài be',tay:{mau:'#5fae6b',tayDai:true,toi:.5,dai:.24,rong:.112},
//     than(k,sau){k.nep()},duoi(k,f){quan(k,f,{mau:'#cdb68c',rong:.38,lung:'#b59c70'})}});
// Quần có nẹp khóa chữ nhật, gấu dừng ở cổ giày, thắt lưng nằm dưới đùi khi ngồi. Tay áo bám đúng khuỷu.
// Giày ảnh: đặt spec.giay='chay-trang' (tên trong giay14/giay.json). Trẻ con đặt giayCo 1.3. A.giay đổi đôi theo lúc diễn, A.tat=true là đang đi tất.
(()=>{
const SK=window.StickKit;if(!SK||window.May14)return;
// Bộ nút dáng, giống DANG14 trong khop14.js. Đặt ở đây để trang xem vai cũng vẽ như trong phim.
Object.assign(SK,{cuonMin:1.6,khuyuTay:true,dauDui:.3,giayThang:true});
const MUC='#241f2b',CHI='#fff4d8a8',{PI,sin,cos,min,max,hypot,atan2,sign,abs}=Math;
const ton=(h,k)=>'#'+[1,3,5].map(i=>{const n=parseInt(h.slice(i,i+2),16);return Math.round(n+(k>0?255-n:n)*k).toString(16).padStart(2,'0')}).join('');
const tr=(a,b,t)=>a+(b-a)*t,em=x=>{const t=min(1,max(0,x));return t*t*(3-2*t)};
// Tư thế đang vẽ: quần, tà áo và tay áo đọc bước chân, độ gập, độ xoay từ đây.
let tu={},tuVai={};
const goc=SK.drawCharacter;SK.drawCharacter=(c,s,o)=>{const cu=tu,cs=tuVai;tu=o||{};tuVai=s||{};try{return goc(c,s,o)}finally{tu=cu;tuVai=cs}};
// ---------- Xương tay chân ----------
// Cùng công thức với dong-co/mrdee/ong14.js và character.js: vải bám đúng đường xương đang vẽ, kể cả khuỷu rơi, gối gập và người xoay ngang.
const kep=x=>min(1,max(0,x||0)),them=x=>kep((x||0)-1),hongX=(w,x)=>min(w*.25,.2)*(1-.5*kep(x))*(1-.6*them(x)),beNgang=x=>(1-.1*kep(x))*(1-.1*them(x)),vaiX=(s,w,x)=>w*(s*.4+kep(x)*(s<0?.16:-.1))*(1-.6*them(x));
function xuong(a,b,c,gap,bo=.27){
 const doan=[];
 if(gap){const r=(p,q)=>{const l=hypot(p[0]-q[0],p[1]-q[1])||1e-6,k=min(bo,.45*l)/l;return[q[0]+(p[0]-q[0])*k,q[1]+(p[1]-q[1])*k]},m=r(a,b),n=r(c,b),g=(p,q)=>[(p[0]+q[0])/2,(p[1]+q[1])/2];doan.push([a,g(a,m),m],[m,b,n],[n,g(n,c),c])}else doan.push([a,b,c]);
 const P=[];for(const [p,q,e] of doan)for(let i=P.length?1:0;i<=24;i++){const t=i/24,X=(1-t)*(q[0]-p[0])+t*(e[0]-q[0]),Y=(1-t)*(q[1]-p[1])+t*(e[1]-q[1]),l=hypot(X,Y)||1e-6;P.push({p:[(1-t)**2*p[0]+2*t*(1-t)*q[0]+t*t*e[0],(1-t)**2*p[1]+2*t*(1-t)*q[1]+t*t*e[1]],u:[X/l,Y/l]})}
 let L=0;P.forEach((q,i)=>{if(i)L+=hypot(q.p[0]-P[i-1].p[0],q.p[1]-P[i-1].p[1]);q.s=L});
 const tai=s=>{let i=1;while(i<P.length-1&&P[i].s<s)i++;const A=P[i-1],B=P[i],k=min(1,max(0,(s-A.s)/((B.s-A.s)||1e-6))),u=[tr(A.u[0],B.u[0],k),tr(A.u[1],B.u[1],k)],l=hypot(...u)||1;u[0]/=l;u[1]/=l;const du=s<0?s:s>L?s-L:0;return{p:[tr(A.p[0],B.p[0],k)+u[0]*du,tr(A.p[1],B.p[1],k)+u[1]*du],u,n:[u[1],-u[0]]}};
 // Điểm cách xương x. Lòng gập thì vải dồn lại, không cắt qua nhau.
 const mep=(s,x)=>{const q=tai(s),a=tai(s-.07).u,b=tai(s+.07).u,cong=((b[0]-a[0])*q.n[0]+(b[1]-a[1])*q.n[1])/.14,k=cong*sign(x);const d=k>0?sign(x)*.92/k*Math.tanh(abs(x)*k/.92):x;return[q.p[0]+q.n[0]*d,q.p[1]+q.n[1]*d]};
 return{L,tai,mep};
}
// ---------- Đồ nghề may ----------
function kim(c){
 const p=(d,f,s,w=.01)=>{const q=d instanceof Path2D?d:new Path2D(d);if(f){c.fillStyle=f;c.fill(q)}if(s){c.strokeStyle=s;c.lineWidth=w;c.stroke(q)}return q};
 const k={c,p,l:(d,s=CHI,w=.007)=>p(d,null,s,w),
  vai(h,a=-.55,b=.55){const g=c.createLinearGradient(a,0,b,.09);for(const [t,v] of [[0,-.32],[.17,-.13],[.43,.12],[.66,.03],[.86,-.09],[1,-.3]])g.addColorStop(t,ton(h,v));return g},
  doi(f){for(const s of [1,-1]){c.save();c.scale(s,1);f(s);c.restore()}},
  chi(d,s=CHI,w=.0045){c.save();c.setLineDash([.016,.012]);k.l(d,s,w);c.restore()},
  cat(d,f){c.save();c.clip(d instanceof Path2D?d:new Path2D(d));f();c.restore()},
  cuc(x,y,m='#f3e3c0',r=.02){c.beginPath();c.ellipse(x,y+.006,r,r*.72,0,0,7);c.fillStyle='#1b151f88';c.fill();c.beginPath();c.ellipse(x,y,r,r*.72,0,0,7);c.fillStyle=m;c.fill();c.strokeStyle='#2c232c88';c.lineWidth=.004;c.stroke()},
  soi(m='#ffffff',a='1c',buoc=.016){for(let x=-.6;x<.61;x+=buoc)k.l('M'+x+' 0V1.05',m+a,.0035)},
  ngang(m='#1d1526',a='16'){for(let y=.12;y<1.04;y+=.014)k.l('M-.62 '+y+'Q0 '+(y+.02)+' .62 '+y,m+a,.003)},
  nep(){k.l('M-.33 .5Q-.24 .66 -.3 .86M.36 .46Q.25 .67 .31 .9M-.12 .8Q-.02 .86 .12 .82','#1a122238',.014)}};
 k.O=(x,y,f)=>{c.save();c.translate(x,y);f(k);c.restore()};
 return k;
}
// Chiều cao đôi đang đi, đơn vị D. Gấu quần dừng ngay cổ giày. Đang đi tất thì tính theo đôi sắp xỏ, xỏ xong gấu không nhảy.
const caoGiay=()=>{const A=tu.anim||{},s=tuVai,g=SK.giayAnh?.[A.giay??s.giay];return A.tat?s.tatCao||.16:g?g.dai*(s.giayCo||1)*g.anh.naturalHeight/g.anh.naturalWidth:A.shoes?.108*(s.giayTo||1):.1};
// Khung hông: gốc ở khớp hông, đơn vị D, không gập theo thân. G là mặt đất.
function hong(c,D,y,w,h,ve){const A=tu.anim||{},P=tu.pose||{},foot=tu.foot||tuVai.foot||2.68,H=h/D,W=w/D;c.save();c.translate(0,y+h-.12*D);c.rotate(-((P.bend||0)+(A.bend||0)));c.scale(D,D);c.lineJoin=c.lineCap='round';
 const G=foot-H-.18,xo=A.xoay||0,hx=hongX(W,xo),chan=(xo?[1,-1]:[-1,1]).filter(s=>!A.anChan?.includes(s<0?'L':'R')).map(s=>{const L=s<0,lb=(L?P.legL:P.legR)??-s*.03,fx=s*(hx+.02)+((L?A.footL:A.footR)??s*(A.stepX||0)),fy=G-((L?A.liftL:A.liftR)||0),gap=L?A.gapL:A.gapR;
  return{s,lb,fx,fy,gap,x:xuong([s*hx,.04],gap||[s*hx-lb*2.5,(.04+fy)/2+((L?A.goiL:A.goiR)||0)],[fx,fy],gap)}});
 const nga=(xo?1:.8)*((P.bend||0)+(A.bend||0));ve(kim(c),{nga,cap:([a,b])=>[a*cos(nga)-b*sin(nga),a*sin(nga)+b*cos(nga)],G,W,H,hx,xo:kep(xo),chan,giay:caoGiay(),eo:.4*W+.012});c.restore()}
// Quần dài: hai ống bám đường cong chân, gấu phủ cổ giày.
function quan(k,f,{mau,rong=.33,loe=0,van,gau,ly,soc,lung,eo=true}){
 const {c}=k,{eo:E,chan}=f,ngoiCa=f.xo>.5&&chan.length>0&&chan.every(q=>q.gap&&em((q.x.L-(q.fy-.04))/.12)>.5),cap=ngoiCa?-.088:-.105;
 // Ngồi thì đùi nằm trước bụng: vẽ thắt lưng trước, đùi đè lên, đầu thắt lưng không thò ra ngoài.
 const thatLung=()=>{if(!eo)return;c.save();c.rotate(f.nga);const B=lung||ton(mau,-.12),q=k.p(f.xo?`M${-E+.012} -.152Q0 -.092 ${E-.012} -.152Q${E+.012} -.15 ${E+.01} -.112Q${E+.008} -.078 ${E-.014} -.074Q0 -.012 ${-E+.014} -.074Q${-E-.008} -.078 ${-E-.01} -.112Q${-E-.012} -.15 ${-E+.012} -.152Z`:`M${-E-.004} -.15Q0 -.115 ${E+.004} -.15L${E+.006} -.07Q0 -.035 ${-E-.006} -.07Z`,B,MUC,.012);k.chi(f.xo?`M${-E+.02} -.09Q0 -.03 ${E-.02} -.09`:`M${-E} -.085Q0 -.05 ${E} -.085`,'#fff4d866');c.restore();return q};
 if(ngoiCa){c.save();c.rotate(f.nga);c.globalCompositeOperation='destination-out';c.fillStyle='#000';c.fill(new Path2D(`M${-E*1.4} -.1H${E*.8}V.4H${-E*1.4}Z`));c.restore()} // ngồi: xoá đáy thân que phía lưng, chỉ còn quần
 c.save();c.rotate(f.nga);if(eo&&chan.length)k.p(ngoiCa?`M${-E*.8} ${cap}H${E*.8}Q${E*.6} .02 0 .03Q${-E*.6} .02 ${-E*.8} ${cap}Z`:f.xo?`M${-E*.9} ${cap}H${E*.9}Q${E*.8} .15 0 .16Q${-E*.8} .15 ${-E*.9} ${cap}Z`:`M${-E*.94} ${cap}H${E*.94}L.24 .07H-.24Z`,ton(mau,-.16),f.xo?null:MUC,.014);c.restore();if(ngoiCa)thatLung();
 const trongOng=[];for(const q of chan){const {s,x}=q,n=26,gauY=max(.07,f.giay*.74)*(1-.26*em((abs(x.tai(x.L-.05).u[0])-.12)/.5)),dai=x.L-gauY-.015,mep=(v,ngoai)=>{const half=(rong+loe*em(v))/2*min(1.15,.72+f.W*.35)*(1+f.xo*tr(.12,-.24,em((v-.5)*2))),ngoi=f.xo>.5&&q.gap?em((x.L-(q.fy-.04))/.12):0,truoc=(ngoai?s:-s)>0,goc=v=>{const p=x.mep(dai*min(1,v),(ngoai?s:-s)*half*(ngoi?tr(1,truoc?tr(.5,1,em(v/.6)):s>0?tr(.6,1,em(v/.6)):1,ngoi):1));return[p[0],min(p[1],q.fy-gauY)]},ve=.3,x0=ngoai?s*E:tr(-s*.004,-s*E*.92,f.xo);if(v>=ve)return goc(v);
   // Từ góc cạp nối mềm vào ống: rời cạp thì buông thẳng xuống, tới ống thì theo chiều đùi. Ngồi thì đường này ôm tròn mông.
   const [xc,yc]=f.cap([x0*(ngoi?.94:1),cap+(truoc?.045*ngoi:0)]),P=goc(ve),e=goc(ve+.02),l=hypot(e[0]-P[0],e[1]-P[1])||1,D=hypot(P[0]-xc,P[1]-yc),h=.38*D,A=[xc,yc+max(0,P[1]-yc)*(.4+.3*f.xo)],B=[P[0]-(e[0]-P[0])/l*h,P[1]-(e[1]-P[1])/l*h],w=max(0,v)/ve,o=1-w;return[0,1].map(i=>o**3*[xc,yc][i]+3*o*o*w*A[i]+3*o*w*w*B[i]+w**3*P[i])};
  const p=new Path2D();p.moveTo(...f.cap([-s*.004,cap]));for(let i=0;i<=n;i++)p.lineTo(...mep(i/n,true));const a=mep(1,true),b=mep(1,false);p.quadraticCurveTo((a[0]+b[0])/2,(a[1]+b[1])/2+.022,b[0],b[1]);for(let i=n;i>=0;i--)p.lineTo(...mep(i/n,false));p.closePath();
  const g=c.createLinearGradient(min(0,s*E*1.2),0,max(0,s*E*1.2),0);for(const [t,v] of s>0?[[0,-.2],[.35,.05],[.6,.12],[1,-.24]]:[[0,-.24],[.4,.12],[.65,.05],[1,-.2]])g.addColorStop(t,ton(mau,v));c.fillStyle=g;c.fill(p);
  const diem=(u,v)=>{const o=mep(v,true),i=mep(v,false);return[tr(i[0],o[0],u),o[1]+.02*sin(u*PI)*v**4]},duong=(u,v0,v1,m,w)=>{const q=new Path2D();for(let i=0;i<=22;i++)q[i?'lineTo':'moveTo'](...diem(u,tr(v0,v1,i/22)));k.l(q,m,w)};
  c.save();c.clip(p);if(van)van({k,diem,duong,s,f});if(ly)duong(.5,.12,.97,ton(mau,.3)+'aa',.009);if(soc)for(const [u,m,w] of soc)duong(u,0,1,m,w);
  k.l((()=>{const q=new Path2D();q.moveTo(...diem(.25,.16));q.quadraticCurveTo(...diem(.5,.2),...diem(.92,.27));return q})(),'#120c1a3a',.02);k.l((()=>{const q=new Path2D();q.moveTo(...diem(.1,.86));q.quadraticCurveTo(...diem(.5,.9),...diem(.86,.84));return q})(),'#120c1a2e',.018);
  if(gau){const q=new Path2D();for(let i=0;i<=8;i++)q[i?'lineTo':'moveTo'](...diem(i/8,gau.v??.965));k.l(q,gau.mau,gau.w??.05);if(gau.chi)k.chi(q,gau.chi)}else{const q=new Path2D();for(let i=0;i<=8;i++)q[i?'lineTo':'moveTo'](...diem(i/8,.968));k.l(q,ton(mau,-.3)+'cc',.006)}c.restore();k.l(p,MUC,.018);trongOng.push(Array.from({length:14},(_,i)=>mep(.02+i*.02,false)))}
 // Nẹp khóa quần: hình chữ nhật từ cạp xuống đáy, rộng vừa bằng khe hai ống nên không còn hở mảng tam giác.
 if(eo&&f.xo<.3&&trongOng.length===2&&!chan.some(q=>q.gap)){const r=.05,[A,B]=trongOng,i=A.findIndex((p,j)=>abs(p[0]-B[j][0])>=2*r-.012),d=i<0?.2:min(.2,max(.07,(A[i][1]+B[i][1])/2));
  c.save();c.rotate(f.nga);k.p(`M${-r} ${cap}H${r}V${d}H${-r}Z`,ton(mau,-.03));k.l(`M${-r} ${cap}V${d}M${r} ${cap}V${d}`,ton(mau,-.4),.007);k.l(`M${-r} ${d}H${r}`,MUC,.018);k.chi(`M${-r+.014} ${cap}V${d-.022}H${r-.014}V${cap}`,ton(mau,.35));k.l(`M0 ${cap}V${d-.04}`,ton(mau,-.35),.006);c.restore()}
 if(!ngoiCa)return thatLung()
}
// Váy hoặc tà dài: từ eo xuống, hở trước tuỳ mẫu, đưa theo bước chân.
function vay(k,f,{mau,dai=1,rong=.42,cao=-.12,ho=0,van,gau,tang}){
 const {c}=k,{eo:E,chan,G}=f,Y=tr(cao,G-.085,dai),lech=(chan[0].fx+chan.at(-1).fx)/2*dai*.8,X=max(rong*(.75+f.W*.32),dai>.8?max(...chan.map(q=>q.s*q.fx))+.12-abs(lech)*.3:0);
 const canh=s=>`M${s*ho*.35} ${cao}L${s*E} ${cao}C${s*(E+.03)} ${tr(cao,Y,.3)} ${lech*.4+s*X*.93} ${tr(cao,Y,.6)} ${lech+s*X} ${Y}Q${lech+s*X*.55} ${Y+.035} ${lech+s*ho} ${Y+.03}Z`;
 for(const s of ho?[-1,1]:[0]){const d=ho?canh(s):`M${-E} ${cao}L${E} ${cao}C${E+.03} ${tr(cao,Y,.3)} ${lech*.4+X*.93} ${tr(cao,Y,.6)} ${lech+X} ${Y}Q${lech} ${Y+.07} ${lech-X} ${Y}C${lech*.4-X*.93} ${tr(cao,Y,.6)} ${-E-.03} ${tr(cao,Y,.3)} ${-E} ${cao}Z`;
  const p=k.p(d,k.vai(mau,-X*1.05,X*1.05));k.cat(p,()=>{for(const u of [-.72,-.4,-.08,.26,.6])k.l(`M${u*E} ${cao}Q${u*E*1.1} ${tr(cao,Y,.5)} ${lech+u*X} ${Y+.05}`,'#150e1d30',.016);van?.(k,{X,Y,E,cao,lech,s});if(gau)k.l(ho?`M${lech+s*X*1.05} ${Y-.035}Q${lech+s*X*.55} ${Y} ${lech+s*ho*.9} ${Y-.005}`:`M${lech-X*1.05} ${Y-.035}Q${lech} ${Y+.035} ${lech+X*1.05} ${Y-.035}`,gau,.05)});k.l(p,MUC,.018)}
}
// Đường cánh tay đang vẽ, gốc ở vai, đơn vị D. Tập bật khuỷu thật thì gập ở khuỷu, không thì theo đường cong cũ.
function tay(D,hands,C,s){
 const b=SK.BUILD[C.build||'normal'],P={armL:[-.2,.7,.12],armR:[.2,.7,-.12],...C.pose,...tu.pose},xo=tu.anim?.xoay||0,w=(C.bodyW||b.w)*beNgang(xo),x=vaiX(s,w,xo)*D,y=(.66-(tu.foot||C.foot||2.68))*D;
 const a=s<0?P.armL:P.armR,dx=(hands[s][0]-x)/D,dy=(hands[s][1]-y)/D,cx=a[2]??-.12*s,cy=a[3]||0;
 return{x,y,X:(C.dang14||SK).khuyuTay?xuong([0,0],SK.khuyuDiem([dx,dy,cx,cy]),[dx,dy],true,.1):xuong([0,0],[dx/2+cx,dy/2+cy],[dx,dy])};
}
// Tay dài: ống vải bám đúng cánh tay que, dừng ở cổ tay để còn thấy bàn tay. toi: tới đâu trên cánh tay (.8 là cổ tay, .5 là khuỷu).
function taydai(c,D,hands,C,{mau,rong=.09,vien,toi=.8,phong=1,ke},ben){
 for(const s of ben?[ben]:[-1,1]){const {x,y,X}=tay(D,hands,C,s),n=24,dai=min(toi*.76,X.L-.075),huong=u=>X.tai(u/toi*dai).u;
  const mep=(u,k)=>X.mep(u*dai,-tr(rong,.062*phong,em(u))*k);
  c.save();c.translate(x,y);c.scale(D,D);c.lineJoin=c.lineCap='round';const k=kim(c),q=new Path2D(),[hx,hy2]=huong(0);
  q.moveTo(...mep(0,1));for(let i=1;i<=n;i++)q.lineTo(...mep(i/n,1));for(let i=n;i>=0;i--)q.lineTo(...mep(i/n,-1));const A=mep(0,-1),B=mep(0,1);q.bezierCurveTo(A[0]-hx*.12,A[1]-hy2*.12,B[0]-hx*.12,B[1]-hy2*.12,...B);q.closePath();
  const m0=mep(.4,1),m1=mep(.4,-1),g=c.createLinearGradient(m0[0],m0[1],m1[0],m1[1]);g.addColorStop(0,ton(mau,-.24));g.addColorStop(.45,ton(mau,.1));g.addColorStop(1,ton(mau,-.2));k.l(q,MUC,.026);c.fillStyle=g;c.fill(q);
  k.cat(q,()=>{const vong=(u,m,w)=>{const a=mep(u,1.1),e=mep(u,-1.1),[h,j]=huong(u*toi);k.l(`M${a[0]} ${a[1]}Q${(a[0]+e[0])/2+h*.02} ${(a[1]+e[1])/2+j*.02} ${e[0]} ${e[1]}`,m,w)};if(ke)for(let u=.08;u<.95;u+=.13)vong(u,ke,.014);for(const u of [.46,.54])vong(u,'#1a122233',.012);if(vien)vong(.965,vien,.045)});
  c.restore()}
}
// Tay cộc: ống ngắn phủ khớp vai, ngả theo đúng đoạn tay nó bọc. dai: chiều dài ống, đơn vị D.
function tayao(c,D,hands,C,m,ben){
 if(m.tayDai)return taydai(c,D,hands,C,m,ben);
 const {mau,dai=.155,rong=.09,vien,phong,vanTay}=m;
 for(const s of ben?[ben]:[-1,1]){const {x,y,X}=tay(D,hands,C,s),[tx,ty]=X.tai(min(dai,X.L*.62)).p;
  c.save();c.translate(x,y);c.rotate(atan2(-tx,ty));c.scale(D,D);c.lineJoin=c.lineCap='round';const k=kim(c),r=rong,l=dai,e=r*(phong||1.12),g=c.createLinearGradient(-r,0,r,0);g.addColorStop(0,ton(mau,-.24));g.addColorStop(.45,ton(mau,.1));g.addColorStop(1,ton(mau,-.2));
  const p=k.p(`M${-e} ${l}L${-r} -.01C${-r} -.13 ${r} -.13 ${r} -.01L${e} ${l}Q0 ${l+.026} ${-e} ${l}Z`,g);if(vanTay)k.cat(p,()=>vanTay(k,l,r));if(vien)k.l(`M${-e+.006} ${l-.014}Q0 ${l+.01} ${e-.006} ${l-.014}`,vien,.024);k.l(p,MUC,.012);c.restore()}
}
/** May đồ cho vai id. m: {kieu: tả bằng lời, tay: {mau,tayDai,dai,rong,phong,toi,vien,ke}, than(k,sau): vẽ thân áo, duoi(k,f,sau): vẽ quần, váy}. */
function may(id,m){const C=window.CAST[id];if(!C)throw Error('Chưa khai báo vai '+id);(window.maymoi??={})[id]=m.kieu;
 for(const back of [false,true]){
  C[back?'clothesBack':'clothes']=(c,D,x,y,w,h)=>{c.save();c.translate(0,y);c.scale(w,h);c.lineJoin=c.lineCap='round';const k=kim(c),W=w/D,H=h/D;c.fillStyle=k.vai(C.body.color);c.fillRect(-.8,-.1,1.6,1.3);k.O=(nx,ny,f)=>{c.save();c.translate(nx,ny);c.scale(1/W,1/H);f(k);c.restore()};m.than(k,back);c.restore()};
  C[back?'clothesBackOver':'clothesOver']=(c,D,x,y,w,h)=>hong(c,D,y,w,h,(k,f)=>m.duoi(k,f,back));
 }
 C.toiTay=!m.tay?0:m.tay.tayDai?m.tay.toi??.8:(m.tay.dai??.155)/.76;if(m.tay)C.propBehind=(c,D,hands,K,ben)=>tayao(c,D,hands,C,m.tay,ben);
}
const hoa=(k,x,y,r,m,g)=>k.O(x,y,()=>{for(let i=0;i<5;i++){k.c.save();k.c.rotate(i*PI*.4);k.c.beginPath();k.c.ellipse(0,-r*.62,r*.36,r*.52,0,0,7);k.c.fillStyle=m;k.c.fill();k.c.restore()}k.c.beginPath();k.c.arc(0,0,r*.27,0,7);k.c.fillStyle=g;k.c.fill()});
const tron=(k,x,y,r,f,s,w=.008)=>k.O(x,y,()=>{k.c.beginPath();k.c.arc(0,0,r,0,7);if(f){k.c.fillStyle=f;k.c.fill()}if(s){k.c.strokeStyle=s;k.c.lineWidth=w;k.c.stroke()}});
const coTronLen=(k,m,b)=>{const d=b?'M-.27 -.02Q0 .1 .27 -.02':'M-.27 -.06Q-.2 .22 0 .22Q.2 .22 .27 -.06';k.l(d,ton(m,-.35),.075);k.l(d,m,.052)};
// ---------- Mũ nón vẽ riêng, đè lên tóc ----------
const mu=(id,ve)=>{window.CAST[id].headOver=window.CAST[id].muSau=(c,D)=>{c.save();c.scale(D,D);c.lineJoin=c.lineCap='round';ve(kim(c));c.restore()}};
/** Nạp ảnh giày. ds bỏ trống thì nạp đủ bộ chung. Đôi riêng của tập: {ten:{anh,truoc,dai,ngang}} với đường dẫn ảnh. Trả lời hứa window.choGiay, canh.js phải await trước khi dựng. */
const nhaGiay=new URL('giay14/',document.currentScript.src);
function napGiay(rieng={}){
 // Chờ onload, vì decode() đứng im khi thẻ trình duyệt nằm sau.
 const nap=async(k,q,a,b)=>{const [anh,truoc]=await Promise.all([a,b].map(u=>new Promise((ok,hong)=>{const i=new Image();i.onload=()=>ok(i);i.onerror=()=>hong(Error('Không tải được ảnh giày '+u));i.src=u})));SK.giayAnh[k]={...q,anh,truoc}};SK.giayAnh??={};
 return window.choGiay=fetch(new URL('giay.json',nhaGiay)).then(r=>{if(!r.ok)throw Error('Không đọc được bộ giày giay14/giay.json');return r.json()}).then(ds=>Promise.all([...Object.entries(ds).map(([k,q])=>nap(k,q,new URL(k+'.png',nhaGiay),new URL(k+'-truoc.png',nhaGiay))),...Object.entries(rieng).map(([k,q])=>nap(k,q,q.anh,q.truoc))])).then(()=>SK.giayAnh);
}
/** Cỡ để dựng đôi giày 3D cho khớp với giày đang đi trên chân: chiều cao mét đưa vào api.model({height}). co: cỡ người, giayCo như trong spec. */
const caoGiay3D=(ten,co=1,giayCo=1)=>SK.giayAnh[ten].cao*.5*co*giayCo;
window.May14={may,quan,vay,taydai,tayao,hong,kim,xuong,hoa,tron,coTronLen,mu,ton,napGiay,caoGiay3D,MUC,CHI};
napGiay();
})();
