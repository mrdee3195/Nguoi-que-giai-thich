// Ready-to-wear combinations only affect clothing. Keep hair, pose and facial performance.
export const looks={
 skyOffice:['Sơ mi xanh','skyStripe','original','original','officeCottonF',{color:'#d3e0ed',pantsColor:'#f7f7f7',watch:'classic'}],
 blackOffice:['Đen đai nâu','knotShoulder','original','original','officeDrapeF',{color:'#1a1920',pantsColor:'#181818',earrings:'pearl'}],
 office:['Công sở','collar','vest','blazer','suit',{color:'#faf1d7',middleColor:'#94645f',watch:'classic'}],
 autumn:['Chiều thu','turtle','knit','trench','linen',{color:'#384054',middleColor:'#b4694b',bracelet:'leather',necklace:'coin'}],
 uniform:['Đến lớp','collar','argyle','original','pleat',{color:'#f3ebd9',earrings:'pearl',bracelet:'thread'}],
 street:['Dạo phố','striped','original','jean','cuff',{pantsColor:'#87523d',necklace:'star',watch:'sport'}],
 campus:['Sân trường','tee','hood','varsity','sport',{color:'#eae5cb',watch:'sport'}],
 tea:['Trà chiều','mandarin','original','original','skirt',{color:'#a44645',pantsColor:'#3e2e4a',necklace:'jade',earrings:'jade',bracelet:'jade'}],
 pottery:['Xưởng gốm','polo','bib','original','khaki',{color:'#385460',middleColor:'#c17d4e',bracelet:'beads'}],
 winter:['Ngày lạnh','hoodie','original','parka','jogger',{color:'#dfccae',outerColor:'#a74e39',hat:'beanie',glasses:'round'}],
 gallery:['Triển lãm','tee','cardigan','linen','sailor',{color:'#edd0aa',middleColor:'#64415f',earrings:'ring',necklace:'pearl'}],
 jazz:['Đêm nhạc','collar','suspender','original','suit',{hat:'fedora',color:'#dfd0c2',watch:'gold'}],
 road:['Đường xa','tee','denim','leather','cargo',{color:'#eee3cf',glasses:'dark',necklace:'silver',bracelet:'silver'}],
 studio:['Thư phòng','wrap','original','haori','linen',{color:'#e8d2b4',necklace:'beads',bracelet:'beads'}]
};
export function combination(id){
 const [name,shirt,middle,outer,pants,bits]=looks[id];
 return {shirt,middle,outer,pants,accessory:'original',hat:'original',earrings:'original',watch:'original',
   glasses:'original',necklace:'original',bracelet:'original',color:undefined,middleColor:undefined,outerColor:undefined,pantsColor:undefined,...bits};
}
// A cast preset includes hair. Never override expression, motion or actor placement.
export const castStyles={
 lead:['Trưởng nhóm','office','bob',{glasses:'square',earrings:'pearl',hairColor:'#512f33'}],
 librarian:['Thủ thư','autumn','wave',{necklace:'coin',hairColor:'#78402d'}],
 pupil:['Học sinh','uniform','twin',{hairColor:'#3e2a2b'}],
 maker:['Thợ ảnh','street','quiff',{hairColor:'#593831',glasses:'round'}],
 runner:['Vận động viên','campus','buzz',{hairColor:'#282536',bracelet:'thread'}],
 host:['Chủ quán trà','tea','bun',{hairColor:'#302832'}],
 ceramic:['Thợ gốm','pottery','braid',{hairColor:'#843e2e'}],
 traveller:['Du khách','winter','curl',{hairColor:'#653831'}],
 designer:['Nhà thiết kế','gallery','long',{hairColor:'#352539',bracelet:'pearl'}],
 musician:['Nhạc công','jazz','grey',{hairColor:'#a49b9b',glasses:'round'}],
 driver:['Tài xế','road','shag',{hairColor:'#302a33'}],
 calligrapher:['Thư pháp','studio','curtain',{hairColor:'#5a4546'}]
};
export function castLook(id){
 const [,look,hair,opts]=castStyles[id];
 return {...combination(look),person:'original',hair,...opts};
}
