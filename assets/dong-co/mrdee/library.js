import {motions,gesture} from './motion.js';
import {wear,dress} from './wardrobe.js';
// Data only. IDs, not names, are persisted so a project survives a relabel.
export const groups={
 person:'Nhân vật',shirt:'Trang phục',accessory:'Phụ kiện',model:'Đồ vật',room:'Bối cảnh',
 material:'Vật liệu',action:'Động tác',mood:'Biểu cảm',camera:'Máy quay',
 weather:'Môi trường',sound:'Tiếng động',music:'Nhạc & giọng'
};
export const presets={
 person:{original:'Tạo hình gốc',scholar:'Thư sinh',clerk:'Viên chức',elder:'Cao tuổi',artist:'Họa sĩ',student:'Sinh viên'},
 ...wear,
 accessory:{original:'Như cũ',glasses:'Kính tròn',cap:'Mũ lưỡi trai',hat:'Nón lá'},
 room:{original:'Bối cảnh gốc',ridge:'Triền núi',grove:'Rừng trúc',gallery:'Sảnh gỗ'},
 material:{wood_floor_deck:'Sàn gỗ',castle_brick_01:'Gạch',cobblestone_05:'Đá lát',white_plaster_rough_01:'Vữa trắng',concrete_floor_02:'Bê tông',fabric_pattern_07:'Vải'},
 action:{original:'Diễn xuất gốc',nod:'Gật đầu',listen:'Lắng nghe',wave:'Vẫy tay',point:'Chỉ tay',breathe:'Thở sâu',bow:'Cúi chào',...motions},
 mood:{original:'Theo lời',neutral:'Bình thường',happy:'Vui',laugh:'Cười',surprised:'Ngạc nhiên',worried:'Lo lắng',angry:'Tức giận',sad:'Buồn',thinking:'Suy tư',peaceful:'Thư thái',tired:'Mệt',awe:'Trầm trồ',smug:'Tự đắc'},
 weather:{clear:'Trong',mist:'Sương',snow:'Tuyết',rain:'Mưa',leaves:'Lá rơi'}
};
export const day={dawn:'Bình minh',day:'Ban ngày',sunset:'Chiều tà',night:'Ban đêm'};
export const original='original';
export function appearance(hero,base,e,st) {
 // Restore callbacks as well as colours when changing scene or undoing a costume.
 const spec=hero.spec;
 for(const k of ['build','body','hairBackView','propBehind','hairTop','hairFront','hairBack','headOver','clothes','clothesOver','clothesBack','clothesBackOver'])spec[k]=base[k];

 const skin=e.person,acc=e.accessory;
 const changed=skin&&skin!==original;
 if(changed)spec.hairFront=spec.hairBack=spec.hairTop=spec.hairBackView=spec.headOver=undefined;
 const kind=acc&&acc!==original?acc:!e.glasses&&changed&&['clerk','elder'].includes(skin)?'glasses':'';
 if(kind){
   const previous=spec.headOver;
   spec.headOver=(c,D,K)=>{
     previous?.(c,D,K);c.save();c.scale(D,D);c.strokeStyle='#1c2328';c.lineWidth=.022;
     if(kind==='glasses'){
       for(const x of [-.18,.18]){c.beginPath();c.arc(x,0,.148,0,Math.PI*2);c.stroke()}
       c.beginPath();c.moveTo(-.04,0);c.lineTo(.04,0);c.stroke();
     }else{
       c.fillStyle=kind==='hat'?'#dbaf64':'#a64932';
       c.beginPath();c.moveTo(-.58,-.29);c.lineTo(kind==='hat'?0:-.25,-.7);c.lineTo(.58,-.29);c.closePath();c.fill();c.stroke();
       c.fillRect(-.57,-.31,1.2,.052);
     }
     c.restore();
   };
 }
 // The shared legacy cap draws a row of strokes. Suppress those strokes for original V11 cast only.
 if(!changed&&(!e.hair||e.hair==='original')){
   for(const key of ['hairTop','hairFront','hairBackView','hairBack'])if(base[key]){
     spec[key]=(c,D,K,...args)=>base[key](c,D,{...K,hairCap:(ctx,d,o)=>K.hairCap(ctx,d,{...o,strand:'#00000000'})},...args);
   }
 }
 dress(spec,e,changed?(skin==='artist'?'scarf':skin==='clerk'?'coat':'collar'):undefined,st);
}
export function act(st,e,t,ctx){
 if(e.mood&&e.mood!==original)st.expr=e.mood;
 const a=st.anim,b=Math.sin(t*3.1);
 if(ctx)gesture(a,e.action,t,ctx);
 switch(e.action){
   case 'nod':a.headDy+=.078*(1-b);break;
   case 'listen':a.headRot+=.11;a.gazeX=.6;break;
   case 'bow':a.bend=(a.bend||0)+.15*(1-b);a.headDy+=.08*(1-b);break;
   case 'breathe':a.headDy+=.05*Math.cos(t*1.7);break;
   case 'point':case 'wave':{
     const side=['R','L'].find(k=>!a['hand'+k]?.[2]);if(!side)break;
     a['hand'+side]=[(side==='R'?1:-1)*(e.action==='wave'?.76+.18*Math.sin(t*8):1.18),e.action==='wave'?-2.8:-2.15,1];
     break;
   }
 }
}
