const paths={
 folder:'M2 7V5q0-1 1-1h6l3 3h9q1 0 1 1v10q0 2-2 2H4q-2 0-2-2ZM2 10H22',
 copy:'M8 9Q8 8 9 8H20Q21 8 21 9V20Q21 21 20 21H9Q8 21 8 20ZM15 5V4Q15 3 14 3H4Q3 3 3 4V14Q3 15 4 15H5',
 lookup:'M17 17l4 4M18 10.5a7.5 7.5 0 1 1-15 0 7.5 7.5 0 1 1 15 0',
 'Kho đồ':'M3 8l9-5 9 5-9 5z M3 8v9l9 5 9-5V8M12 13v9M7.5 5.5l9 5',
 'Nhân vật':'M16 7a4 4 0 1 1-8 0 4 4 0 1 1 8 0ZM4 21v-2a6 6 0 0 1 6-6h4a6 6 0 0 1 6 6v2Z',
 'Bối cảnh':'M5 4h14q2 0 2 2v12q0 2-2 2H5q-2 0-2-2V6q0-2 2-2M3 17l5-5 4 4 4-5 5 6M11 8a1.5 1.5 0 1 1-3 0 1.5 1.5 0 1 1 3 0',
 'Máy quay':'M4 6h10q2 0 2 2v8q0 2-2 2H4q-2 0-2-2V8q0-2 2-2M16 10l6-3v10l-6-3Z',
 'Đồ vật':'M3 6h10m5 0h3M3 12h2m5 0h11M3 18h10m5 0h3M18 6a2.5 2.5 0 1 1-5 0 2.5 2.5 0 1 1 5 0M10 12a2.5 2.5 0 1 1-5 0 2.5 2.5 0 1 1 5 0M18 18a2.5 2.5 0 1 1-5 0 2.5 2.5 0 1 1 5 0',
 SFX:'M2 10v4m4-8v12m4-15v18m4-13v8m4-11v14m4-9v4',
 'Nhạc nền':'M9 17V6l12-3v13M9 10l12-3M9 17a3.5 3 0 1 1-7 0 3.5 3 0 1 1 7 0M21 16a3.5 3 0 1 1-7 0 3.5 3 0 1 1 7 0',
 'Duyệt cảnh':'M4 4h16v13H9l-5 4z M8 10l3 3 5-6',
 undo:'M9 5 3 11l6 6M4 11h10q7 0 7 8',redo:'M15 5l6 6-6 6M20 11H10q-7 0-7 8',
 history:'M3 4v6h6M3 10a9 9 0 1 1 1 7M12 7v5l4 2',
 save:'M4 4h12l4 4v12H4ZM8 4v6h8V4M8 20v-6h8v6',
 render:'M12 16V3m-5 5 5-5 5 5M4 14v6h16v-6',
 before:'M12 2v20M9 5H3v14h6m6-14h6v14h-6',
 safe:'M9 3v18m6-18v18M3 9h18M3 15h18',
 photo:'M2 8h5l2-3h6l2 3h5v12H2z M16 14a4 4 0 1 1-8 0 4 4 0 1 1 8 0',
 sound:'M3 9h4l5-5v16l-5-5H3zM16 8q4 4 0 8M19 5q6 7 0 14',
 check:'M21 11v1a9 9 0 1 1-6-8M8 11l4 4 10-11',
 search:'M16 10a6 6 0 1 1-12 0 6 6 0 1 1 12 0m-2 5 6 6',
 full:'M9 4H4v5m11-5h5v5m0 6v5h-5m-6 0H4v-5',
 time:'M4 4h16v4H4zm0 7h9v3H4zm5 6h11v3H9z',
 layers:'M3 7l9-4 9 4-9 4zM3 12l9 4 9-4M3 17l9 4 9-4',
 star:'M12 3l2.9 5.9 6.5.9-4.7 4.6 1.1 6.4-5.8-3-5.8 3 1.1-6.4-4.7-4.6 6.5-.9Z',
 plus:'M5 12h14M12 5v14',minus:'M5 12h14',right:'M9 5l7 7-7 7',back:'M19 12H5m6-6-6 6 6 6',
 play:'M7 4l13 8-13 8Z',pause:'M6 5h4v14H6zM14 5h4v14h-4z',
 prev:'M6 5v14m12 0L9 12l9-7Z',next:'M18 5v14M6 5l9 7-9 7Z',
 done:'M4 13l5 5L20 6',close:'M6 6l12 12M6 18 18 6',trash:'M4 6h16M6 6l1 15h10l1-15M9 6V3h6v3M10 10v7m4-7v7'
};
export function icon(id,w=17){
 const ns='http://www.w3.org/2000/svg',s=document.createElementNS(ns,'svg'),p=document.createElementNS(ns,'path');
 for(const [k,v] of Object.entries({viewBox:'0 0 24 24',width:w,height:w,stroke:'currentColor',fill:['play','pause','prev','next'].includes(id)?'currentColor':'none','stroke-width':1.75,'stroke-linejoin':'round','stroke-linecap':'round','aria-hidden':'true'}))s.setAttribute(k,v);
 p.setAttribute('d',paths[id]);s.append(p);return s;
}
export function decorate(){
 for(const k of ['undo','redo','prev','next','plus','minus','close','full','history','save','render','before','safe','photo','sound','check']){
   const b=document.getElementById(k);if(!b)continue;
   const label=b.title||b.textContent;
   if(b.classList.contains('icon'))b.textContent='';
   b.prepend(icon(k));b.title=label;b.setAttribute('aria-label',label);
 }
 for(const el of document.querySelectorAll('[data-icon]'))el.prepend(icon(el.dataset.icon));
}
