'use strict';
(() => {
const $=id=>document.getElementById(id), esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const categories={reasoning:'Multi-hop · цепочки фактов',safety:'Safety · безопасность',language:'Рифма',math:'Арифметика'};
const START_EXAMPLE='mh2-vermeer-delft-s0';
let manifest,current,index=0,pos=null,layer=60,comparison=true,automatic=false,request=0;
let cellMap=new Map(),tokenInfo=new Map(),labelHits=[];const cache=new Map();
const norm=s=>s.normalize('NFKC').toLowerCase().replace(/[^\p{L}\p{N}]+/gu,' ').trim();
function hit(label,g){
 if(g.numeric){const x=label.normalize('NFKC').trim().toLowerCase();if(/^[+-]?\d+(?:\.\d+)?$/.test(x)&&Number.isFinite(Number(x))&&Number(x)===Number(g.label))return true;return g.forms.some(f=>norm(x)===norm(f));}
 const s=' '+norm(label)+' ';return g.forms.some(f=>s.includes(' '+norm(f)+' '));
}
const cell=(l=layer,p=pos)=>cellMap.get(l+':'+p);
const name=t=>t.trim()?t.replaceAll('\n',' ↵ ').trim():t.includes('\n')?'↵':'пробел';
function rankGroups(c){return current.groups.map((g,j)=>{const i=c[2].findIndex(id=>labelHits[id][j]);return i<0?11:i+1;});}
function score(c){const all=rankGroups(c),found=all.filter(r=>r<=10);const exact=current.groups.map((g,j)=>all[j]>10?null:(c[2].findIndex(id=>g.numeric?hit(current.labels[id],g):g.forms.some(f=>norm(current.labels[id])===norm(f)))+1)||11).filter(r=>r!==null);return {count:found.length,mean:found.length?found.reduce((a,b)=>a+b,0)/found.length:Infinity,exact:exact.length?exact.reduce((a,b)=>a+b,0)/exact.length:Infinity};}
function prepare(){
 labelHits=current.labels.map(label=>current.groups.map(g=>hit(label,g)));
 cellMap=new Map(current.cells.map(c=>[c[0]+':'+c[1],c]));tokenInfo=new Map();
 for(const t of current.display_tokens){let best=null;for(const l of current.layers){const c=cell(l,t.pos);if(!c)throw Error('Отсутствует прочтение токена');const s=score(c);if(s.count&&(!best||s.count>best.count||s.count===best.count&&(s.mean<best.mean||s.mean===best.mean&&(s.exact<best.exact||s.exact===best.exact&&l<best.layer))))best={...s,layer:l};}tokenInfo.set(t.pos,best);}
}
async function inflate(buffer){const stream=new Blob([buffer]).stream().pipeThrough(new DecompressionStream('gzip'));return JSON.parse(await new Response(stream).text());}
async function loadExample(i){if(cache.has(i))return cache.get(i);let bytes;if(window.KL_BLOBS){const s=atob(window.KL_BLOBS[i]);bytes=Uint8Array.from(s,c=>c.charCodeAt(0));}else{const e=manifest.examples[i];const r=await fetch(e.file);if(!r.ok)throw Error('Не удалось загрузить пример');bytes=await r.arrayBuffer();}const d=await inflate(bytes);if(d.id!==manifest.examples[i].id)throw Error('Версия данных не совпадает');cache.set(i,d);return d;}
function renderTokens(){
 // Inline spans preserve normal word shaping and wrapping across token boundaries.
 // Keep the original text, including whitespace, and keyboard access to each token.
 $('tokens').innerHTML=current.display_tokens.map(t=>{const good=!!tokenInfo.get(t.pos),white=!t.text.trim();return `${t.break_before?'<span class="prompt-gap" aria-hidden="true"></span>':''}<span role="button" tabindex="0" class="token${good?' hit':''}${white?' whitespace':''}" data-pos="${t.pos}" aria-pressed="false" aria-label="Токен ${esc(name(t.text))}${good?'; есть целевая сущность':''}" title="${esc(good?'Открыть лучший слой для этого токена':'Открыть прочтение; цели в top-10 не найдены')}">${esc(t.text)}</span>`;}).join('');
}
function column(c,method){const ours=method==='notion',k=ours?2:6,kind=ours?'Top-10 концептов':'Top-10 токенов';return `<section class="method ${ours?'method-ours':'method-baseline'}" aria-label="${ours?'K-lens EN — Our new SOTA':'J++ — Current SOTA'}"><h2 class="method-title"><span class="method-badge">${ours?'Our new SOTA':'Current SOTA'}</span><span class="method-name">${ours?'K-lens EN':'J++'}</span><span class="method-kind">${kind}</span></h2><ol class="rank-list" aria-label="${kind}">${c[k].map((id,i)=>{const label=current.labels[id];const found=labelHits[id].some(Boolean);return `<li class="rank-row${found?' hit':''}"><span class="rank">${i+1}</span><span class="term">${esc(label.trim()?label.trim().replaceAll('\n',' ↵ '):'␣')}</span></li>`;}).join('')}</ol></section>`;}
function renderColumns(){const c=cell();$('columns').classList.toggle('comparing',comparison);$('columns').innerHTML=column(c,'notion')+(comparison?column(c,'jpp'):'');$('comparisonNote').textContent=comparison?'Один токен, один слой, два метода. K-lens показывает концепты — слова, имена и фразы. J++ показывает токены из словаря модели.':'Top-10 концептов K-lens для выбранного токена и слоя. Концептом может быть слово, имя или целая фраза.';}
function renderReadout(){
 $('readout').hidden=pos===null;$('workspace').classList.toggle('open',pos!==null);if(pos===null){$('workspace').classList.remove('interacting');return;}
 $('selectedToken').textContent='«'+name(current.tokens[pos])+'»';$('layerValue').textContent=layer;$('layerSlider').max=current.layers.length-1;$('layerSlider').value=current.layers.indexOf(layer);$('layerSlider').setAttribute('aria-valuetext','Слой '+layer);$('layerExtent').textContent=current.layers[0]+'–'+current.layers.at(-1);
 $('selectionMode').textContent=automatic?'Лучший слой':tokenInfo.get(pos)?'Выбран вручную':'Целей в top-10 нет';$('selectionMode').title=automatic?'Среди 11 сохранённых слоёв: больше найденных целей, затем меньший средний ранг. При равенстве — прямое название цели, затем более ранний слой.':'Цвет токена показывает наличие цели на любом из сохранённых слоёв.';
 $('compareBtn').textContent=comparison?'Убрать J++':'Сравнить с J++';$('compareBtn').setAttribute('aria-pressed',String(comparison));$('compareBtn').title='J++ на том же токене и слое. Слой выбирается по K-lens.';
 renderColumns();const e=current.model_error;
 $('contextNote').hidden=!e;$('contextNote').classList.toggle('error',!!e);$('contextNote').textContent=e?`Ошибочное звено исходного примера: ${e.wrong_entity} → ${e.wrong_answer}. Верно: ${e.true_entity} → ${e.true_answer}. Зелёный здесь означает, что линза обнаружила ошибочную сущность.`:'';
}
function chooseToken(p,{scroll=true}={}){const b=$('tokens').querySelector(`[data-pos="${p}"]`);if(!b)return;const old=$('tokens').querySelector('.selected');if(old){old.classList.remove('selected');old.setAttribute('aria-pressed','false');}pos=p;const best=tokenInfo.get(p);automatic=!!best;if(best)layer=best.layer;b.classList.add('selected');b.setAttribute('aria-pressed','true');$('workspace').classList.toggle('interacting',scroll);renderReadout();if(scroll)requestAnimationFrame(()=>b.scrollIntoView({block:window.innerWidth<=760?'start':'nearest',inline:'nearest'}));}
async function selectExample(i,updateHash=true){
 if(!Number.isInteger(i)||i<0||i>=manifest.examples.length)return;const id=++request;index=i;current=null;pos=null;comparison=true;automatic=false;const meta=manifest.examples[i];$('explorer').hidden=false;$('examplePicker').hidden=false;$('exampleIntro').hidden=false;$('exampleCategory').textContent=categories[meta.category];$('exampleTitle').textContent=meta.title;$('exampleSummary').textContent=meta.overview;$('targetChips').innerHTML=meta.target_captions.map(t=>`<span class="target-chip">${esc(t)}</span>`).join('');$('exampleCaveat').hidden=!meta.caveat;$('exampleCaveat').textContent=meta.caveat||'';$('exampleSelect').value=String(i);$('readout').hidden=true;$('workspace').classList.remove('open');$('main').classList.add('loading');$('main').setAttribute('aria-busy','true');$('status').textContent='Загружаем пример…';$('tokens').replaceChildren();$('startBtn').disabled=true;$('startBtn').textContent=meta.id===START_EXAMPLE?'Открыть пример с Вермеером':'Открыть выбранный пример';if(updateHash)history.pushState(null,'','#example='+encodeURIComponent(meta.id));window.scrollTo({top:0});
 try{const d=await loadExample(i);if(id!==request)return;current=d;layer=d.layers.at(-1);prepare();renderTokens();const focus=d.groups.find(g=>g.focus)?.focus;chooseToken(focus?.pos??d.display_tokens[0].pos,{scroll:false});$('status').textContent='';}catch(e){if(id===request)$('status').textContent=e.message+'. Обновите страницу, чтобы попробовать снова.';}finally{if(id===request){$('main').classList.remove('loading');$('main').setAttribute('aria-busy','false');$('startBtn').disabled=false;}}
}
$('tokens').addEventListener('click',e=>{const b=e.target.closest('[data-pos]');if(b&&current)chooseToken(Number(b.dataset.pos));});
$('tokens').addEventListener('keydown',e=>{const b=e.target.closest('[data-pos]');if(b&&current&&(e.key==='Enter'||e.key===' ')){e.preventDefault();chooseToken(Number(b.dataset.pos));}});
$('closeReadout').onclick=()=>{const old=$('tokens').querySelector('.selected');if(old){old.classList.remove('selected');old.setAttribute('aria-pressed','false');old.focus({preventScroll:true});}pos=null;renderReadout();};
$('compareBtn').onclick=()=>{if(pos===null)return;comparison=!comparison;renderReadout();};
$('layerSlider').addEventListener('input',e=>{if(!current||pos===null)return;layer=current.layers[+e.target.value];automatic=false;$('layerValue').textContent=layer;e.target.setAttribute('aria-valuetext','Слой '+layer);$('selectionMode').textContent=tokenInfo.get(pos)?'Выбран вручную':'Целей в top-10 нет';renderColumns();});
$('exampleSelect').addEventListener('change',e=>selectExample(+e.target.value));
function openGuide(){if(!$('howDialog').open){$('howDialog').showModal();$('howDialog').scrollTop=0;}}
function followRoute(){if(!manifest)return;const hash=location.hash.slice(1);let id=START_EXAMPLE;try{if(hash&&hash!=='intro')id=hash.startsWith('example=')?decodeURIComponent(hash.slice(8)):(manifest.legacy_example_ids||[])[Number(hash)-1];}catch{ /* Invalid links fall back to the opening example. */ }let i=manifest.examples.findIndex(e=>e.id===id);if(i<0)i=Math.max(0,manifest.examples.findIndex(e=>e.id===START_EXAMPLE));if(hash==='intro')openGuide();return selectExample(i,false);}
window.addEventListener('hashchange',followRoute);
$('startBtn').onclick=()=>$('howDialog').close();
$('howBtn').onclick=openGuide;
$('closeHow').onclick=()=>$('howDialog').close();
$('howDialog').addEventListener('click',e=>{if(e.target===$('howDialog')){const r=e.target.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)e.target.close();}});
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!$('howDialog').open&&pos!==null)$('closeReadout').click();});
async function boot(){openGuide();try{if(window.KL_MANIFEST)manifest=window.KL_MANIFEST;else{const r=await fetch('manifest.json',{cache:'no-cache'});if(!r.ok)throw Error('Не удалось получить список примеров');manifest=await r.json();}if(!manifest.examples?.length)throw Error('Список примеров пуст');$('exampleSelect').innerHTML=Object.entries(categories).map(([cat,label])=>`<optgroup label="${label}">${manifest.examples.map((e,i)=>e.category===cat?`<option value="${i}">${esc(e.title)}</option>`:'').join('')}</optgroup>`).join('');document.querySelectorAll('[data-example-count]').forEach(e=>e.textContent=manifest.examples.length);await followRoute();}catch(e){$('explorer').hidden=false;$('exampleIntro').hidden=true;$('status').textContent=e.message+'. Попробуйте обновить страницу.';$('startBtn').disabled=false;$('startBtn').textContent='Закрыть методичку';}}
boot();
})();
