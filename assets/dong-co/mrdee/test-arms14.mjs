import assert from 'node:assert/strict';
import {naturalArms,phoneHands,installArms} from './arms14.js';

for(const side of ['L','R']){
  for(let frame=0;frame<69;frame++){
    const st={anim:{}}, t=frame/30;
    const grip=(k,[x,y,z])=>{st.anim['hand'+k]=[x,-y,1];assert.ok(Number.isFinite(z))};
    phoneHands(st,grip,[0,1.68,0],t,side);
    const before=structuredClone(st);
    naturalArms(st);
    assert.deepEqual(st.anim,before.anim);
    assert.equal(st.pose['arm'+side][2],side==='L'?-.065:.065);
    assert.equal(st.pose[side==='L'?'armR':'armL'][2],side==='L'?.125:-.125);
  }
}
for(const build of ['thin','normal','fat']){
  const run=k=>{
    const st={anim:k==null?{}:{handR:[.1,-1.67,k]}};
    naturalArms(st,{build});
    return st.pose.armR[2];
  };
  assert.equal(run(0),run(null));
  for(let i=1;i<=30;i++)assert.ok(Math.abs(run(i/30)-run((i-1)/30))<.01);
}
const api={actors:new Map(),plan:{v10:{}}};
installArms(api);
for(const [id,override,track,back] of [['a',false],['a',true,{armR:[[0,0,.4,-.1]]}],['a',true,{},true]]){
  const st={anim:{},back,pose:{armR:[.2,.4,-.1]}};
  api.perform10({st,id,track,shot:{actors:{[id]:{naturalArms:override}}}});
  assert.equal(st.pose.armR[2],-.1);
}
console.log('PASS · mirrored typing, contacts, release, manual poses');
