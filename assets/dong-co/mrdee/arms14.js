// StickKit measures positions in head diameters. Change only the quadratic
// control point: the existing contact, sleeve and wrist solvers keep the hand.
const shapes={thin:[.6,1.48],normal:[.8,1.41],fat:[1.2,1.45]};
function ramp(x){
  const t=Math.min(1,Math.max(0,x));
  return t*t*(3-2*t);
}
export function naturalArms(st,spec={},track={}){
  if(!st.anim||st.back)return;
  const a=st.anim,pose=st.pose||{},base=spec.pose||{};
  const [width,bottom]=shapes[spec.build]||shapes.normal;
  const shoulder=.4*(spec.bodyW||width);
  const hip=(spec.bodyBot||bottom)-.12;
  const bend=(pose.bend??base.bend??0)+(a.bend||0);
  for(const side of [-1,1]){
    const suffix=side<0?'L':'R',key='arm'+suffix;
    if(track[key]?.length)continue;
    const arm=pose[key]||base[key]||[side*.2,.7,-side*.12];
    const goal=a['hand'+suffix];
    let dx=arm[0],dy=arm[1],weight=1;
    // Use the same resting curve at zero contact and after release.
    let curve=arm[2]??0;
    // Keep authored outward elbows, including phoneHands' asymmetric grip.
    if(side*curve>=.04)continue;
    if(dy>.24 && side*dx>=0 && side*dx<.36 && side*curve<0){
      curve=side*Math.min(.032,dy*.08);
      st.pose={...st.pose,[key]:[dx,dy,curve]};
    }
    if(goal){
      const [x,y,k]=goal;
      if(!(k>0))continue;
      const rel=y+(st.foot||spec.foot||2.68)-hip;
      dx=x*Math.cos(bend)+rel*Math.sin(bend)-side*shoulder;
      dy=hip-x*Math.sin(bend)+rel*Math.cos(bend)-.66;
      weight=ramp(k);
    }
    // Fade out for a raised hand, an extended reach or a cross-body gesture.
    const inward=-side*dx;
    weight*=ramp((dy-.04)/.16)*ramp((.89-dy)/.2)
      *ramp((inward+.04)/.15)*ramp((shoulder+.22-inward)/.15);
    if(!weight)continue;
    const target=side*Math.min(.125,.35*dy,.065+.25*Math.max(0,inward-.14));
    if(side*curve>=Math.abs(target))continue;
    st.pose={...st.pose,[key]:[arm[0],arm[1],curve+(target-curve)*weight]};
  }
}

// A horizontal phone. Keep the support hand at the edge and tap with the other.
// grip(side, worldPoint) is the shot's own world-to-character projection.
export function phoneHands(st,grip,center,u,tap='R'){
  const [x,y,z]=center,sign=tap==='L'?-1:1;
  const lift=.5-.5*Math.cos(u*16.8);
  st.pose={...st.pose,armL:[-.08,.34,sign>0?-.125:-.065],armR:[.08,.34,sign>0?.065:.125]};
  grip(sign>0?'L':'R',[x-sign*.077,y+.033,z-.031]);
  grip(tap,[x+sign*(.027+.014*Math.sin(u*7)),y+.045+.017*lift,z-.009+.01*Math.cos(u*4)]);
}

export function installArms(api){
  const prior=api.perform10;
  api.perform10=ctx=>{
    prior?.call(api,ctx);
    const {id,st,shot,track}=ctx;
    if(shot.actors[id]?.naturalArms===false)return;
    naturalArms(st,api.actors.get(id)?.spec,track);
  };
}
