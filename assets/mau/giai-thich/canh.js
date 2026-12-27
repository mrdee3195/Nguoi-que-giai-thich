import {THREE as T} from '../../dong-co/dong-co.js';
import {roundedV9} from '../../dong-co/v9.js';

export async function build(api){
  const room=api.room('nha');
  // Mẫu dùng hình khối và chất liệu vẽ bằng mã, mở được ngay khi chưa tải mô hình nào.
  const wood=new T.MeshStandardMaterial({color:'#9a6a45',roughness:.62});
  const table=roundedV9(room,[1.46,.06,.76],wood,.014);
  table.position.set(.15,.76,.52);
  for(const x of [-.49,.79])for(const z of [.23,.81])
    roundedV9(room,[.065,.73,.065],wood).position.set(x,.365,z);
  api.dep14.san(room,'xuong-ca',{w:6,d:6,pos:[0,0,0]});
  const plaster=new T.MeshStandardMaterial({color:'#b8c0b7',roughness:.9});
  roundedV9(room,[5,.92,.14],plaster).position.set(0,.46,-1.05);
  roundedV9(room,[2.32,2.55,.14],plaster).position.set(-1.34,2.195,-1.05);
  roundedV9(room,[2.68,.06,.23],wood).position.set(1.16,.95,-1.05);
  for(const x of [-.16,.58,1.32])
    roundedV9(room,[.04,2.4,.055],wood).position.set(x,2.18,-1.08);
  const phone=new T.Group();
  roundedV9(phone,[.142,.024,.258],new T.MeshStandardMaterial({color:'#443349',roughness:.33,metalness:.45})).position.y=.012;
  const glass=new T.MeshPhysicalMaterial({color:'#263249',roughness:.19,clearcoat:.85,emissive:'#7ebfff'});
  roundedV9(phone,[.132,.004,.248],glass,.002).position.y=.025;
  api.prop('may',phone,{grip:[-.066,.017,0],normal:[0,1,0],ground:.79,width:.25,depth:.36});
  api.animate=()=>{glass.emissiveIntensity=api.props.get('may').state?.power??0};
}
