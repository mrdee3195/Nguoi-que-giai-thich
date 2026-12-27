// Runtime-independent. Shared by the compiler, browser and Studio.
const labels=['Nhấc thìa','Cầm cốc','Đẩy kéo hộp','Nhấn nút','Bê thùng','Vặn nắp','Nhặt bóng','Thả bóng','Ném hai tay','Đỡ hai tay','Đưa hộp','Nhận hộp','Mở cửa','Kéo ngăn','Bấm điện thoại','Viết tên','Rót nước','Uống nước','Nhấc hộp tạ','Kéo thùng','Đẩy thùng','Tuột tay','Rơi điện thoại','Thử lại'];
export const actions=Object.freeze({
 ...Object.fromEntries(labels.map((label,i)=>['D'+String(i+1).padStart(2,'0'),label]).filter(([code])=>code!=='D16')),
 D15B:'Nghe điện thoại',D15C:'Lướt điện thoại',T01:'Đi ngang',T01A:'Đi tới',T01B:'Đi xa nhìn từ sau',T02:'Quay và quan sát',T03:'Giơ tay, nhún vai, gật đầu',T04:'Ngồi và đứng lên',T05:'Lên bậc',T06:'Xuống bậc',
 N01:'Vấp rồi gượng lại',N02:'Ngã ngửa',N03:'Nhún và nhảy',N04:'Ngồi bệt xuống đất',N05:'Đứng dậy từ đất',
 N06:'Ngồi xuống ghế',N07:'Đứng lên khỏi ghế',N08:'Ngả lưng nằm xuống',N09:'Nằm rồi ngồi dậy',N10:'Nhảy lên bậc thang',N11:'Nhảy nhún liên tục'
});
export function check(v){
 const valid=(n,a,b)=>n===undefined||Number.isFinite(n)&&n>=a&&n<=b;
 if(!v||typeof v.code!=='string'||!Object.hasOwn(actions,v.code)||
   Object.keys(v).some(k=>!['code','speed','start','loop','props',...(v.code==='N10'?['bac','rong','cao']:v.code==='N11'?['lan']:[])].includes(k))||
   !valid(v.bac,1,8)||!valid(v.lan,1,60)||v.lan!==undefined&&!Number.isInteger(v.lan)||!valid(v.rong,.4,1.4)||!valid(v.cao,.1,.8)||
   !valid(v.speed,.1,6)||!valid(v.start,0,3600)||
   [v.loop,v.props].some(b=>b!==undefined&&typeof b!=='boolean'))throw Error('Sai động tác V14');
 return v;
}
