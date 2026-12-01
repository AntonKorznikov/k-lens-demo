(() => {
'use strict';
const $=id=>document.getElementById(id),root=$('numberGeometry'),svg=$('geometryPlot'),NS='http://www.w3.org/2000/svg';
const HOME={yaw:.03,pitch:2.98,zoom:1};
let data,pending,width=1000,height=620,drag=null,frame=0;
const state={...HOME,selected:10,tens:true,lines:true};
const fmt=x=>new Intl.NumberFormat('ru-RU',{maximumSignificantDigits:4}).format(x);
const pct=x=>new Intl.NumberFormat('ru-RU',{maximumFractionDigits:1}).format(100*x)+'%';
function node(tag,attrs={},text){const e=document.createElementNS(NS,tag);for(const [k,v]of Object.entries(attrs))e.setAttribute(k,String(v));if(text!==undefined)e.textContent=text;return e;}
function color(n){const t=(n+100)/200,a=[55,123,136],b=[209,139,66];return `rgb(${a.map((v,i)=>Math.round(v+(b[i]-v)*t)).join(',')})`;}
function queue(){if(!frame)frame=requestAnimationFrame(()=>{frame=0;draw();});}
function select(n){if(!data||!Number.isInteger(n)||n< -100||n>100)return;state.selected=n;$('geometryNumber').value=n;draw();}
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
  dot.append(node('title',{},`Число ${p.number}${p.number%10===0?' · кратно 10':''}\nPC1 ${fmt(p.xyz[0])} · PC2 ${fmt(p.xyz[1])} · PC3 ${fmt(p.xyz[2])}`));group.append(dot);
 }
 const labels=projected.filter(p=>p.number===state.selected||(state.tens&&p.number%10===0)||(!state.tens&&[-100,0,100].includes(p.number)))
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
function load(){
 if(pending)return pending;
 pending=(async()=>{
  try{
   const r=await fetch('data/number-geometry-layer-25-78f4231ba2f5.json');if(!r.ok)throw Error('Не удалось загрузить геометрию чисел');
   const d=await r.json();if(d.layer!==25||d.geometry!=='whitened_unit'||d.points.length!==201||d.points.some((p,i)=>p.number!==i-100||p.xyz.length!==3||p.xyz.some(x=>!Number.isFinite(x))))throw Error('Данные геометрии не совпадают с описанием');
   data=d;$('geometryStatus').hidden=true;$('geometryVariance').textContent=`Три PC: ${pct(d.pca.explained_variance.reduce((a,b)=>a+b,0))} дисперсии`;resize();
  }catch(e){$('geometryStatus').textContent=e.message+'. Обновите страницу, чтобы попробовать снова.';pending=null;}
 })();return pending;
}
$('geometryTens').onchange=e=>{state.tens=e.target.checked;draw();};
$('geometryLines').onchange=e=>{state.lines=e.target.checked;draw();};
$('geometryNumber').addEventListener('input',e=>select(e.target.valueAsNumber));
$('geometryHome').onclick=()=>{Object.assign(state,HOME);state.tens=true;$('geometryTens').checked=true;draw();};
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
