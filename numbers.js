(() => {
'use strict';
const $=id=>document.getElementById(id),root=$('numberGeometry'),svg=$('geometryPlot'),NS='http://www.w3.org/2000/svg';
const HOME={yaw:.03,pitch:2.98,zoom:1};
const DATASETS={numbers:{file:'data/number-geometry-layer-25-78f4231ba2f5.json',range:[-100,100],home:HOME,selected:10},years:{file:'data/year-geometry-layer-25-6e12e1a536e1.json',range:[1900,1999],home:{yaw:.73,pitch:.46,zoom:1},selected:1984}};
let data,width=1000,height=620,drag=null,frame=0;const loaded=new Map(),pending=new Map();
const state={...HOME,dataset:'numbers',selected:10,tens:true,lines:true};
const fmt=x=>new Intl.NumberFormat('ru-RU',{maximumSignificantDigits:4}).format(x);
const pct=x=>new Intl.NumberFormat('ru-RU',{maximumFractionDigits:1}).format(100*x)+'%';
function node(tag,attrs={},text){const e=document.createElementNS(NS,tag);for(const [k,v]of Object.entries(attrs))e.setAttribute(k,String(v));if(text!==undefined)e.textContent=text;return e;}
function color(n){const range=DATASETS[state.dataset].range,t=(n-range[0])/(range[1]-range[0]),a=[55,123,136],b=[209,139,66];return `rgb(${a.map((v,i)=>Math.round(v+(b[i]-v)*t)).join(',')})`;}
function queue(){if(!frame)frame=requestAnimationFrame(()=>{frame=0;draw();});}
function select(n){const range=DATASETS[state.dataset].range;if(!data||!Number.isInteger(n)||n<range[0]||n>range[1])return;state.selected=n;$('geometryNumber').value=n;draw();}
function draw(){
 if(!data)return;
 const pts=data.points,cy=Math.cos(state.yaw),sy=Math.sin(state.yaw),cp=Math.cos(state.pitch),sp=Math.sin(state.pitch);
 const rotate=p=>({x:p[0]*cy+p[1]*sy,y:-p[0]*sy*sp+p[1]*cy*sp+p[2]*cp,z:p[0]*sy*cp-p[1]*cy*cp+p[2]*sp});
 const spans=[0,1,2].map(j=>Math.max(...pts.map(v=>Math.abs(v.xyz[j])))*1.12);
 const extents=pts.map(v=>rotate(v.xyz));
 for(let j=0;j<3;j++)for(const sign of [-1,1]){const p=[0,0,0];p[j]=spans[j]*sign;extents.push(rotate(p));}
 const xmin=Math.min(...extents.map(p=>p.x)),xmax=Math.max(...extents.map(p=>p.x)),ymin=Math.min(...extents.map(p=>p.y)),ymax=Math.max(...extents.map(p=>p.y));
 const scale=Math.min((width-105)/Math.max(xmax-xmin,1e-12),(height-90)/Math.max(ymax-ymin,1e-12))*.92*state.zoom;
 const project=p=>{const r=rotate(p);return{x:width/2+scale*(r.x-(xmin+xmax)/2),y:height/2-scale*(r.y-(ymin+ymax)/2),z:r.z};};
 const group=document.createDocumentFragment(),occupied=[];
 for(let j=0;j<3;j++){
  const a=[0,0,0],b=[0,0,0];a[j]=-spans[j];b[j]=spans[j];const p=project(a),q=project(b);
  group.append(node('line',{x1:p.x,y1:p.y,x2:q.x,y2:q.y,class:'geometry-axis'}));
  const x=Math.max(4,Math.min(width-108,q.x+7)),y=Math.max(17,Math.min(height-8,q.y-10));
  group.append(node('text',{x,y,class:'geometry-axis-label'},`PC${j+1} · ${pct(data.pca.explained_variance[j])}`));occupied.push({x:x-3,y:y-15,w:110,h:20});
 }
 const projected=pts.map(v=>({...v,...project(v.xyz)}));
 if(state.lines)group.append(node('polyline',{points:projected.map(v=>`${v.x},${v.y}`).join(' '),class:'geometry-path'}));
 for(const p of [...projected].sort((a,b)=>a.z-b.z)){
  const tens=state.tens&&p.number%10===0,selected=p.number===state.selected;
  if(tens)group.append(node('circle',{cx:p.x,cy:p.y,r:selected?10:8,class:'geometry-tens-ring','pointer-events':'none'}));
  const dot=node('circle',{cx:p.x,cy:p.y,r:selected?6.5:tens?5.4:3.8,fill:color(p.number),
   stroke:selected?'var(--ink)':'none','stroke-width':selected?2:0,'data-geometry-number':p.number,class:'geometry-dot'});
  dot.append(node('title',{},`${state.dataset==='years'?'Год':'Число'} ${p.number}${p.number%10===0?' · кратно 10':''}\nPC1 ${fmt(p.xyz[0])} · PC2 ${fmt(p.xyz[1])} · PC3 ${fmt(p.xyz[2])}`));group.append(dot);
 }
 const labels=projected.filter(p=>p.number===state.selected||(state.tens&&p.number%10===0)||(!state.tens&&[...DATASETS[state.dataset].range,0].includes(p.number)))
  .sort((a,b)=>Number(b.number===state.selected)-Number(a.number===state.selected));
 for(const p of labels){const w=String(p.number).length*8+5;
  for(const [dx,dy]of [[10,-10],[10,20],[-w-10,-10],[-w-10,20],[0,-24],[0,32]]){
   const b={x:p.x+dx,y:p.y+dy-13,w,h:18};if(b.x<3||b.x+w>width-3||b.y<3||b.y+18>height-3)continue;
   if(occupied.some(v=>b.x<v.x+v.w&&b.x+w>v.x&&b.y<v.y+v.h&&b.y+18>v.y))continue;
   group.append(node('text',{x:b.x,y:b.y+13,class:'geometry-number-label'},p.number));occupied.push(b);break;
  }
 }
 svg.replaceChildren(group);
 const p=pts.find(v=>v.number===state.selected);
 $('geometrySelected').textContent=`${p.number%10===0?'Кратно 10 · ':''}PC1 ${fmt(p.xyz[0])} · PC2 ${fmt(p.xyz[1])} · PC3 ${fmt(p.xyz[2])}`;
}
function resize(){width=Math.max(280,svg.getBoundingClientRect().width);height=width<600?440:Math.min(650,width*.61);svg.setAttribute('viewBox',`0 0 ${width} ${height}`);svg.style.height=height+'px';draw();}
async function load(dataset=state.dataset){
 const config=DATASETS[dataset];$('geometryStatus').hidden=false;$('geometryStatus').textContent='Загружаем геометрию…';
 try{
  if(!loaded.has(dataset)){
   if(!pending.has(dataset))pending.set(dataset,(async()=>{const r=await fetch(config.file);if(!r.ok)throw Error('Не удалось загрузить геометрию');const d=await r.json();if(d.layer!==25||d.geometry!=='whitened_unit'||d.points.length!==config.range[1]-config.range[0]+1||d.points.some((p,i)=>p.number!==i+config.range[0]||p.xyz.length!==3||p.xyz.some(x=>!Number.isFinite(x))))throw Error('Данные геометрии не совпадают с описанием');loaded.set(dataset,d);})());
   await pending.get(dataset);
  }
  if(state.dataset!==dataset)return;
  data=loaded.get(dataset);$('geometryStatus').hidden=true;$('geometryVariance').textContent=`Три PC: ${pct(data.pca.explained_variance.reduce((a,b)=>a+b,0))} дисперсии`;resize();
 }catch(e){pending.delete(dataset);if(state.dataset===dataset)$('geometryStatus').textContent=e.message+'. Переключите набор, чтобы попробовать снова.';}
}
$('geometryDataset').onchange=e=>{
 state.dataset=e.target.value;const years=state.dataset==='years',config=DATASETS[state.dataset];Object.assign(state,config.home);state.selected=config.selected;
 data=null;svg.replaceChildren();$('geometrySelected').textContent='';$('geometryNumber').min=config.range[0];$('geometryNumber').max=config.range[1];$('geometryNumber').value=state.selected;
 $('geometryValueLabel').textContent=years?'Выбрать год':'Выбрать число';$('geometryHome').textContent=years?'Исходный вид':'Вид «крылья»';
 $('geometryColorMin').textContent=config.range[0];$('geometryColorMax').textContent=config.range[1];$('geometryCount').textContent=years?'100 лет: 1900…1999':'201 число: −100…100';
 $('geometryObservation').textContent=years?'Годы в основном располагаются вдоль хронологической оси. Некоторые отклоняются от общего ряда: особенно заметен 1984. Кольцами выделены годы, кратные 10. Поверните график и сравните их положение.':'Положительные и отрицательные числа образуют две почти зеркальные ветви. Числа, кратные 10, выделены кольцами и подписаны: в исходном ракурсе они очерчивают верхний край «крыльев».';
 $('geometryMethod').textContent=years?'Для строк «the year 1900» … «the year 1999» собраны векторы K-lens на слое 25 по тем же 100 шаблонам. После whitening и нормировки все 100 векторов спроецированы на первые три компоненты PCA. Цвет показывает год.':'Для каждого числа мы взяли вектор K-lens на слое 25, полученный по 100 шаблонам. После whitening и нормировки спроецировали все 201 вектор на первые три главные компоненты PCA. Цвет показывает значение числа.';
 svg.setAttribute('aria-label',years?'Годы 1900–1999 в 3D PCA на слое 25 Qwen. Вращайте график или используйте кнопки под ним.':'Числа −100…100 в 3D PCA на слое 25 Qwen. Вращайте график или используйте кнопки под ним.');load();
};
$('geometryTens').onchange=e=>{state.tens=e.target.checked;draw();};
$('geometryLines').onchange=e=>{state.lines=e.target.checked;draw();};
$('geometryNumber').addEventListener('input',e=>select(e.target.valueAsNumber));
$('geometryHome').onclick=()=>{Object.assign(state,DATASETS[state.dataset].home);state.tens=true;$('geometryTens').checked=true;draw();};
$('geometryRotate').onclick=()=>{state.yaw+=Math.PI/8;draw();};
$('geometryTilt').onclick=()=>{state.pitch+=.22;draw();};
svg.addEventListener('pointerdown',e=>{drag={x:e.clientX,y:e.clientY,yaw:state.yaw,pitch:state.pitch,moved:false};svg.setPointerCapture(e.pointerId);svg.classList.add('dragging');});
svg.addEventListener('pointermove',e=>{if(!drag)return;const dx=e.clientX-drag.x,dy=e.clientY-drag.y;if(Math.hypot(dx,dy)>3)drag.moved=true;state.yaw=drag.yaw+dx*.008;state.pitch=drag.pitch+dy*.008;queue();});
svg.addEventListener('pointerup',e=>{if(!drag)return;const moved=drag.moved;drag=null;svg.classList.remove('dragging');if(svg.hasPointerCapture(e.pointerId))svg.releasePointerCapture(e.pointerId);if(!moved){const p=document.elementFromPoint(e.clientX,e.clientY)?.closest('[data-geometry-number]');if(p&&svg.contains(p))select(Number(p.dataset.geometryNumber));}});
svg.addEventListener('pointercancel',()=>{drag=null;svg.classList.remove('dragging');});
svg.addEventListener('wheel',e=>{e.preventDefault();state.zoom=Math.max(.6,Math.min(3,state.zoom*Math.exp(-e.deltaY*.001)));queue();},{passive:false});
new ResizeObserver(resize).observe(svg);
window.KL_NUMBER_GEOMETRY={show:async()=>{await load();resize();}};
})();
