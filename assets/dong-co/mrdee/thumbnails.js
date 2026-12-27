import {THREE as T} from '../dong-co.js';
// Preview only. Normalize object dimensions in screen space so trees and small props share a grid.
export function thumbnails(api){
 let r,scene,cam;
 const cache=new Map();
 let chain=Promise.resolve();
 async function draw(file){
   if(!r){
     r=new T.WebGLRenderer({alpha:true,antialias:true,preserveDrawingBuffer:true});
     r.setSize(280,214,false);r.outputColorSpace=T.SRGBColorSpace;
     r.toneMapping=T.ACESFilmicToneMapping;r.toneMappingExposure=1.26;
     scene=new T.Scene();
     const light=new T.DirectionalLight(0xfff2d7,2.3),rim=new T.DirectionalLight(0xd7ddff,1.85);
     light.position.set(-3,5,4);rim.position.set(4,3,-2);
     scene.add(light,rim,new T.HemisphereLight(0xf2f5ff,0xffeddb,2));
     cam=new T.OrthographicCamera(-1.31,1.31,1,-1,.01,500);
     cam.position.set(3.6,2.35,6);cam.lookAt(0,0,0);cam.updateMatrixWorld();
   }
   const group=new T.Group();
   let pivot;
   if(file.startsWith('prop:')){
     pivot=api.props.get(file.slice(5)).pivot.children[0].clone(true);
     pivot.traverse(n=>{
       if(n.isMesh)n.material=Array.isArray(n.material)?n.material.map(m=>m.clone()):n.material.clone();
     });
     group.add(pivot);
   }else ({pivot}=await api.model(file,group,{height:1}));
   const box=new T.Box3().setFromObject(pivot),mid=box.getCenter(new T.Vector3());
   pivot.position.sub(mid);group.updateMatrixWorld(true);
   const ext=new T.Box3();
   group.traverse(n=>{
     if(!n.isMesh)return;
     if(!n.geometry.boundingBox)n.geometry.computeBoundingBox();
     const m=cam.matrixWorldInverse.clone().multiply(n.matrixWorld);
     ext.union(n.geometry.boundingBox.clone().applyMatrix4(m));
   });
   const size=ext.getSize(new T.Vector3());
   group.scale.setScalar(Math.min(2.26/size.x,1.71/size.y));
   scene.add(group);
   try{
     r.render(scene,cam);
     return r.domElement.toDataURL('image/webp',.93);
   }finally{
     scene.remove(group);
     group.traverse(o=>{if(o.isMesh)for(const m of [o.material].flat())m.dispose()});
   }
 }
 return file=>{
   if(!cache.has(file)){
     const task=chain.then(()=>draw(file));
     cache.set(file,task);chain=task.catch(()=>cache.delete(file));
   }
   return cache.get(file);
 };
}
