// One silhouette per cut. Soft patches follow the volume and stay inside the contour.
export const cuts={
 original:'Tóc gốc',neat:'Chải lệch',curtain:'Hai mái',bob:'Tóc bob',wave:'Sóng dài',spike:'Vuốt dựng',bun:'Búi cao',
 curl:'Xoăn ngắn',grey:'Tóc bạc',pixie:'Pixie',pony:'Đuôi ngựa',twin:'Hai bên',braid:'Tết lệch',buzz:'Cắt sát',
 quiff:'Vuốt ngược',long:'Dài thẳng',double:'Hai búi',shag:'Tỉa tầng',crop:'Mái ngố'
};
export const tints=['#292332','#573329','#904831','#b7673b','#d49c5a','#c8bdbe','#6a3d58','#35435c'];
const dark='#201c29';
const standard='M-.518 .03 C-.57 -.37 -.31 -.57 .035 -.55 C.4 -.56 .592 -.268 .514 .047';
const sweep=' Q.48 -.128 .345 -.294 Q.02 -.20 -.23 -.386 Q-.448 -.335 -.518 .03 Z';
const crown={
 neat:'M-.52 .071 C-.612 -.377 -.282 -.56 -.04 -.53 C.13 -.636 .49 -.51 .51 -.282 Q.568 -.126 .506 .068 Q.46 -.181 .31 -.253 Q.02 -.203 -.26 -.361 Q-.414 -.346 -.52 .071Z',
 curtain:'M-.515 .16 C-.697 -.309 -.335 -.695 -.009 -.519 C.379 -.677 .654 -.257 .53 .146 Q.467 .067 .407 -.118 Q.061 -.20 .016 -.397 Q-.074 -.182 -.393 -.133 Q-.45 .09 -.515 .16Z',
 bob:'M-.538 .4 C-.623 .242 -.579 -.239 -.413 -.409 C-.17 -.646 .228 -.595 .392 -.422 C.638 -.169 .56 .232 .599 .404 Q.492 .442 .376 .409 L.415 -.208 Q.316 -.237 .196 -.248 L.154 -.327 L.093 -.248 L-.367 -.255 L-.381 .406Z',
 spike:'M-.522 .045 Q-.538 -.068 -.584 -.254 L-.463 -.224 Q-.56 -.376 -.549 -.527 L-.313 -.409 L-.33 -.69 L-.102 -.499 Q-.053 -.681 .058 -.741 L.135 -.52 L.391 -.681 L.353 -.451 L.584 -.488 L.479 -.283 L.614 -.31 L.504 .021 L.425 -.213 L.272 -.306 L.171 -.248 L.091 -.363 L-.13 -.271 L-.176 -.367 Q-.405 -.31 -.522 .045Z',
 curl:'M-.49 .06 C-.676 .039 -.617 -.13 -.58 -.135 C-.71 -.262 -.593 -.432 -.455 -.42 C-.529 -.595 -.29 -.69 -.182 -.575 C-.13 -.745 .163 -.724 .181 -.581 C.31 -.706 .542 -.555 .467 -.405 C.641 -.428 .703 -.216 .574 -.137 Q.679 .02 .49 .07 L.4 -.18 Q.269 -.155 .2 -.29 Q0 -.165 -.111 -.284 Q-.205 -.165 -.365 -.232Z',
 grey:'M-.531 .06 Q-.635 -.24 -.35 -.414 C-.165 -.655 .24 -.641 .398 -.448 Q.57 -.351 .516 .105 Q.421 .028 .404 -.153 Q.199 -.205 .135 -.413 Q-.015 -.205 -.384 -.183 Q-.43 .004 -.531 .06Z',
 bun:standard+' C.404 -.16 .121 -.144 -.055 -.389 Q-.178 -.263 -.389 -.205 L-.495 .172Z',
 pixie:'M-.51 .116 Q-.622 -.194 -.422 -.384 Q-.442 -.484 -.53 -.464 Q-.35 -.6 -.155 -.546 C.142 -.692 .639 -.497 .538 -.033 L.443 .118 L.384 -.261 Q.298 -.239 .185 -.208 L.218 -.317 Q-.076 -.174 -.338 -.211 L-.28 -.29 Q-.45 -.21 -.51 .116Z',
 quiff:'M-.508 .055 Q-.621 -.33 -.363 -.452 C-.337 -.669 .12 -.777 .42 -.577 Q.484 -.532 .556 -.6 Q.591 -.427 .471 -.374 Q.574 -.231 .527 .081 L.426 -.117 Q.407 -.285 .337 -.286 Q.025 -.226 -.234 -.353 Q-.434 -.298 -.508 .055Z',
 shag:'M-.514 .121 L-.621 .171 Q-.599 -.26 -.435 -.401 L-.56 -.406 Q-.304 -.621 -.095 -.556 Q.128 -.685 .428 -.443 L.568 -.438 L.477 -.382 Q.62 -.145 .612 .184 L.483 .083 L.465 .254 L.365 -.235 L.282 -.192 L.268 -.326 L.026 -.182 L.058 -.328 L-.225 -.221 L-.196 -.298 L-.407 -.165 L-.47 .249Z',
 crop:standard+' L.43 -.189 Q.144 -.268 -.429 -.215Z',
 buzz:'M-.512 .015 C-.496 -.667 .491 -.693 .517 .015 L.432 -.098 L.336 -.284 Q.01 -.344 -.333 -.288 L-.443 -.092Z',
 wave:standard+' Q.435 -.016 .378 -.192 Q.196 -.137 -.129 -.339 Q-.235 -.161 -.417 -.128 L-.476 .264Z',
 long:standard+' L.405 -.092 C.256 -.103 .04 -.253 .011 -.426 C-.055 -.249 -.263 -.142 -.428 -.133 L-.471 .253Z',
 twin:standard+' Q.481 -.08 .414 -.185 L.177 -.25 L.075 -.346 L.091 -.25 L-.292 -.24 L-.405 -.17Z',
 double:standard+' Q.48 -.081 .399 -.186 Q.241 -.179 .019 -.344 Q-.155 -.159 -.43 -.162Z',
 braid:standard+sweep,
 pony:standard+' Q.458 -.045 .361 -.112 Q.019 -.373 -.098 -.372 Q-.127 -.17 -.419 -.092Z'
};
const paths=new Map();
function shape(c,d,fill,stroke=true){
 if(!paths.has(d))paths.set(d,new Path2D(d));
 const p=paths.get(d);c.fillStyle=fill;c.fill(p);
 if(stroke){c.lineWidth=.026;c.strokeStyle=dark;c.lineJoin='round';c.stroke(p)}
 return p;
}
function gloss(c,base){
 const g=c.createRadialGradient(-.144,-.452,.018,-.15,-.38,.756);
 g.addColorStop(0,base);g.addColorStop(.57,base);g.addColorStop(1,dark);return g;
}
function lock(c,d,tint,outline=true){
 const mask=shape(c,d,gloss(c,tint),outline);
 c.save();c.clip(mask);
 shape(c,'M-.525 -.14 Q-.18 -.692 .389 -.385 Q.218 -.584 -.102 -.575 Q-.446 -.491 -.525 -.14Z','#fff2df26',false);
 shape(c,'M-.051 -.339 Q.37 -.161 .65 -.396 L.61 .421 L-.668 .461 Q-.336 -.121 -.051 -.339Z','#160b221d',false);
 c.restore();
}
function bun(c,x,y,r,color){
 c.save();c.translate(x,y);c.rotate(-.25);
 c.beginPath();c.ellipse(0,0,r,r*.88,0,0,Math.PI*2);
 c.fillStyle=color;c.fill();c.lineWidth=.022;c.strokeStyle=dark;c.stroke();
 c.beginPath();c.ellipse(-r*.22,-r*.4,r*.45,r*.19,-.25,0,2*Math.PI);c.fillStyle='#fff7e322';c.fill();
 c.restore();
}
function back(c,h,tint,underHat){
 if(h==='bob')lock(c,'M-.52 .433 Q-.652 -.424 -.14 -.484 Q.565 -.682 .573 .418 Q0 .579 -.52 .433Z',tint);
 if(h==='wave')lock(c,'M-.462 .72 Q-.727 .63 -.58 .29 Q-.75 .07 -.538 -.226 Q-.37 -.605 .209 -.445 Q.663 -.411 .57 .092 Q.78 .31 .55 .522 L.64 .735 Q.413 .786 .353 .57 Q.428 .385 .372 .225 Q0 .015 -.37 .215 Q-.339 .385 -.404 .505 Q-.33 .63 -.462 .72Z',tint);
 if(h==='long')lock(c,'M-.562 .86 L-.545 0 Q-.554 -.41 -.178 -.481 Q.608 -.588 .554 .091 L.564 .83 L.472 .89 L.419 .724 L.376 .875 L.361 .243 Q0 .053 -.366 .243 L-.357 .848 L-.452 .737 L-.482 .9Z',tint);
 if(h==='bun'&&!underHat)bun(c,-.05,-.589,.206,tint);
 if(h==='double'&&!underHat)for(const sign of [-1,1])bun(c,sign*.451,-.424,.205,tint);
 if(h==='pony'||h==='twin')for(const sign of h==='pony'?[1]:[-1,1]){
   c.save();c.scale(sign,1);if(h==='twin')c.translate(-.035,.105);
   lock(c,'M.343 -.282 C.747 -.6 .974 -.172 .731 .314 Q.639 .443 .789 .655 Q.433 .624 .516 .176 Q.589 -.147 .369 -.147Z',tint);
   bun(c,.488,-.281,.072,'#c96960');c.restore();
 }
 if(h==='braid'){
   for(let i=0;i<6;i++)bun(c,.46+Math.sin(i*2.2)*.052,.027+i*.143,.152-i*.012,tint);
   bun(c,.454,.825,.067,'#e9b562');
 }
}
export function styleHair(spec,h,color,underHat){
 if(!h||h==='original')return;
 const tint=color||({grey:'#b8b7b7',curl:'#6c392b',bob:'#613533',curtain:'#473139',wave:'#86462e',twin:'#5d3334',pixie:'#643749',quiff:'#403134',braid:'#4f302b',pony:'#452a36',long:'#24202e',buzz:'#40343b'})[h]||'#302633';
 spec.hairFront=undefined;
 spec.hairBack=(c,D)=>{c.save();c.scale(D,D);back(c,h,tint,underHat);c.restore()};
 spec.hairBackView=(c,D,K,p)=>{
   c.save();c.scale(D,D);const shade=gloss(c,tint);c.restore();
   c.save();c.fillStyle=shade;c.fill(p.path());c.scale(D,D);
   if(h==='long')lock(c,'M-.55 .01 Q0 -.94 .55 .01 L.564 .83 Q.222 .962 -.017 .845 L-.39 .931 L-.55 .852Z',tint);
   if(h==='wave')lock(c,'M-.462 .72 Q-.727 .63 -.58 .29 Q-.75 .07 -.538 -.226 Q-.37 -.605 .209 -.445 Q.663 -.411 .57 .092 Q.78 .31 .55 .522 L.64 .735 Q.38 .83 .114 .666 L-.254 .689Z',tint);
   c.restore();
 };
 spec.hairTop=(c,D,K,backView=false)=>{
   c.save();c.scale(D,D);
   lock(c,underHat&&['spike','curl','quiff'].includes(h)?standard+sweep:crown[h],tint,!backView);
   c.restore();
 };
}
