const fold=x=>x.toLowerCase().normalize('NFD').replace(/\p{M}/gu,'').replaceAll('đ','d').replace(/[^a-z0-9]+/g,' ').trim();
export function suggest(items,text,used=[],duration=Infinity){
 const query=' '+fold(text)+' ';
 const tokens=new Set(query.split(' ').filter(t=>t.length>2));
 const previous=new Set(used);
 const ranked=[];
 for(const a of items){
   if(!a.when)continue;
   const phrases=fold(a.when).split(' ');
   const exact=a.when.split(/[,;/]/).map(fold).some(p=>p.length>=4&&query.includes(' '+p+' '));
   const overlap=[...new Set(phrases)].filter(t=>tokens.has(t)).length;
   const match=exact?10:overlap>=2?overlap:0;
   if(!match)continue;
   ranked.push({a,score:match-(previous.has(a.file)?100:0)-(a.seconds>duration?3:0)});
 }
 return ranked.sort((x,y)=>y.score-x.score||x.a.seconds-y.a.seconds).map(x=>x.a);
}
