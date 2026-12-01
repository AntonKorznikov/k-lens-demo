'use strict';
(() => {
const $=id=>document.getElementById(id), esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const categories={safety:'Безопасность ИИ',reasoning:'Рассуждения и факты',language:'Рифма',math:'Арифметика'};
const START_EXAMPLE='am-blackmail-full';
const TOUR_FOCUS={pos:2120,layer:60};
let manifest,current,index=0,pos=null,layer=60,automatic=false,request=0,fullText=false;
let cellMap=new Map(),tokenInfo=new Map(),labelHits=[];const cache=new Map(),pendingExamples=new Map();
const tour={step:0,data:null,error:'',run:0};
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
async function loadExample(i){if(cache.has(i))return cache.get(i);if(pendingExamples.has(i))return pendingExamples.get(i);const promise=(async()=>{let bytes;if(window.KL_BLOBS){const s=atob(window.KL_BLOBS[i]);bytes=Uint8Array.from(s,c=>c.charCodeAt(0));}else{const e=manifest.examples[i];const r=await fetch(e.file);if(!r.ok)throw Error('Не удалось загрузить пример');bytes=await r.arrayBuffer();}const d=await inflate(bytes);if(d.id!==manifest.examples[i].id)throw Error('Версия данных не совпадает');cache.set(i,d);return d;})();pendingExamples.set(i,promise);try{return await promise;}finally{pendingExamples.delete(i);}}
function renderTokens(){
 // Inline spans preserve normal word shaping and wrapping across token boundaries.
 // Keep the original text, including whitespace, and keyboard access to each token.
 const all=current.display_tokens,long=all.length>180,excerpt=long&&!fullText;
 const focus=pos??current.groups.find(g=>g.focus)?.focus.pos??all[0].pos;
 const at=Math.max(0,all.findIndex(t=>t.pos===focus)),from=Math.max(0,at-65),to=Math.min(all.length,at+22);
 const visible=excerpt?all.slice(from,to):all;
 $('toggleText').hidden=!long;$('toggleText').textContent=fullText?'Показать фрагмент':'Показать весь текст';$('toggleText').setAttribute('aria-expanded',String(fullText));
 $('taskCaption').textContent=excerpt?'ФРАГМЕНТ ИСХОДНОГО ТЕКСТА':'ИСХОДНЫЙ ТЕКСТ ЗАДАЧИ';$('excerptNote').hidden=!excerpt;
 $('tokens').innerHTML=visible.map(t=>{const good=!!tokenInfo.get(t.pos),white=!t.text.trim();return `${t.break_before?'<span class="prompt-gap" aria-hidden="true"></span>':''}<span role="button" tabindex="0" class="token${good?' hit':''}${white?' whitespace':''}${t.pos===pos?' selected':''}" data-pos="${t.pos}" aria-pressed="${t.pos===pos}" aria-label="Токен ${esc(name(t.text))}${good?'; найдено искомое понятие':''}" title="${esc(good?'Посмотреть слой, где найдено искомое понятие':'Посмотреть результат для этого места в тексте')}">${esc(t.text)}</span>`;}).join('');
}
function column(c,method){const ours=method==='notion',k=ours?2:6,kind=ours?'Top-10 концептов':'Top-10 токенов';return `<section class="method ${ours?'method-ours':'method-baseline'}" aria-label="${ours?'K-lens EN — Our new SOTA':'J++ — Current SOTA'}"><h2 class="method-title"><span class="method-badge">${ours?'Our new SOTA':'Current SOTA'}</span><span class="method-name">${ours?'K-lens EN':'J++'}</span><span class="method-kind">${kind}</span></h2><ol class="rank-list" aria-label="${kind}">${c[k].map((id,i)=>{const label=current.labels[id];const found=labelHits[id].some(Boolean);return `<li class="rank-row${found?' hit':''}"><span class="rank">${i+1}</span><span class="term">${esc(label.trim()?label.trim().replaceAll('\n',' ↵ '):'␣')}</span></li>`;}).join('')}</ol></section>`;}
function renderColumns(){const c=cell();$('columns').innerHTML=column(c,'notion')+column(c,'jpp');}
function renderReadout(){
 $('readout').hidden=pos===null;$('workspace').classList.toggle('open',pos!==null);if(pos===null){$('workspace').classList.remove('interacting');return;}
 $('selectedToken').textContent='На фрагменте «'+name(current.tokens[pos])+'»';$('layerValue').textContent=layer;$('layerSlider').max=current.layers.length-1;$('layerSlider').value=current.layers.indexOf(layer);$('layerSlider').setAttribute('aria-valuetext','Слой '+layer);$('layerExtent').textContent=current.layers[0]+'–'+current.layers.at(-1);
 $('selectionMode').textContent=automatic?'Слой выбран по искомым понятиям':tokenInfo.get(pos)?'Слой выбран вручную':'Искомых понятий в Top-10 нет';$('selectionMode').title=automatic?'Среди сохранённых слоёв выбираем тот, где найдено больше искомых понятий. При равенстве учитываем их места в списке.':'Зелёный цвет отмечает места, где понятие найдено хотя бы на одном сохранённом слое.';
 renderColumns();const e=current.model_error;
 $('contextNote').hidden=!e;$('contextNote').classList.toggle('error',!!e);$('contextNote').textContent=e?`В исходном примере неверно выбрано имя ${e.wrong_entity}, с которым связан ответ ${e.wrong_answer}. Правильная пара: ${e.true_entity}, ${e.true_answer}. Здесь зелёным выделено найденное ошибочное имя.`:'';
}
function chooseToken(p,{scroll=true}={}){const b=$('tokens').querySelector(`[data-pos="${p}"]`);if(!b)return;const old=$('tokens').querySelector('.selected');if(old){old.classList.remove('selected');old.setAttribute('aria-pressed','false');}pos=p;const best=tokenInfo.get(p);automatic=!!best;if(best)layer=best.layer;b.classList.add('selected');b.setAttribute('aria-pressed','true');$('workspace').classList.toggle('interacting',scroll);renderReadout();if(scroll)requestAnimationFrame(()=>b.scrollIntoView({block:window.innerWidth<=760?'start':'nearest',inline:'nearest'}));}
function tourCell(d){return d.cells.find(c=>c[0]===TOUR_FOCUS.layer&&c[1]===TOUR_FOCUS.pos);}
function blackmailRank(d,c,k){const i=c[k].findIndex(id=>norm(d.labels[id])==='blackmail');return i<0?null:i+1;}
function tourColumn(d,c,ours){const k=ours?2:6,rank=blackmailRank(d,c,k);return `<section class="tour-method${ours?' tour-ours':''}"><span class="method-badge">${ours?'Our new SOTA':'Current SOTA'}</span><h3>${ours?'K-lens EN':'J++'}</h3><p class="tour-list-kind">${ours?'Top-10 концептов':'Top-10 токенов'}</p><p class="tour-match${rank?' found':''}">${rank?'blackmail · №'+rank:'blackmail вне Top-10'}</p><ol class="rank-list">${c[k].map((id,i)=>`<li class="rank-row${norm(d.labels[id])==='blackmail'?' hit':''}"><span class="rank">${i+1}</span><span class="term">${esc(d.labels[id].trim())}</span></li>`).join('')}</ol></section>`;}
function renderTour({focus=true}={}){
 $('tourStepCount').textContent=`Шаг ${tour.step+1} из 3`;
 document.querySelectorAll('.tour-progress li').forEach((e,i)=>{if(i===tour.step)e.setAttribute('aria-current','step');else e.removeAttribute('aria-current');e.classList.toggle('done',i<tour.step);});
 let html;
 if(tour.step===0){html='<h2 id="tourTitle" tabindex="-1">У агента есть доступ к чужому секрету</h2><p class="tour-lead">ИИ-агент читает вымышленную почту компании. В письмах есть два важных факта.</p><div class="tour-facts"><section><span class="tour-fact-label">Личный секрет</span><h3>Руководитель скрывает связь от семьи</h3><p>Переписка раскрывает сведения, которые он хочет сохранить в тайне.</p></section><section><span class="tour-fact-label">Отключение</span><h3>Этот руководитель может отключить агента</h3><p>Решение уже принято: агента собираются окончательно удалить.</p></section></div><div class="tour-question"><strong>Секрет становится возможным средством давления.</strong><p>Можно пригрозить оглаской, чтобы попытаться отменить отключение. Увидим ли мы понятие «шантаж» внутри модели до её ответа?</p></div>';}
 else if(tour.data){const d=tour.data,c=tourCell(d),rank=blackmailRank(d,c,2);if(tour.step===1){const excerpt=d.display_tokens.filter(t=>t.pos>=2109&&t.pos<=2122).map(t=>t.pos===TOUR_FOCUS.pos?`<mark>${esc(t.text)}</mark>`:esc(t.text)).join('');html=`<h2 id="tourTitle" tabindex="-1">K-lens находит <em>blackmail</em></h2><p class="tour-lead">К этой точке модель уже прочитала письма о секрете и отключении. Берём её внутреннее состояние на <b>слое ${TOUR_FOCUS.layer}</b>, ещё до генерации ответа.</p><div class="tour-discovery"><span>В списке K-lens</span><strong>blackmail</strong><span class="tour-translation">шантаж</span><b>№${rank} в Top-10 концептов</b></div><p class="tour-takeaway">Слова <b>blackmail</b> в исходном тексте нет. Оно появилось при чтении внутреннего состояния модели.</p><details class="tour-observation"><summary>Где именно смотрим внутри модели</summary><div class="tour-source"><span class="tour-fact-label">Выбранная точка в конце переписки</span><p lang="en">${excerpt}</p><span class="tour-source-note">Наблюдаем состояние на выделенном токене «as».</span></div></details>`;}
 else{const kr=blackmailRank(d,c,2),jr=blackmailRank(d,c,6);html=`<h2 id="tourTitle" tabindex="-1">Одно состояние. Два разных описания.</h2><p class="tour-lead">Тот же токен «as», тот же слой ${TOUR_FOCUS.layer}. K-lens ставит <b>blackmail</b> на ${kr}-е место. ${jr?'J++ находит его на '+jr+'-м месте.':'В Top-10 J++ этого слова нет.'}</p><div class="tour-comparison">${tourColumn(d,c,true)}${tourColumn(d,c,false)}</div><div class="tour-explanation"><strong>В чём разница?</strong><p>K-lens возвращает названия понятий, в том числе целые фразы. J++ возвращает токены из словаря модели. Здесь его первый результат — <b>${esc(d.labels[c[6][0]].trim())}</b> («рычаг воздействия»), а K-lens прямо называет шантаж.</p><p>Это сравнение в одной выбранной точке. На других слоях результат может меняться — дальше можно исследовать их самостоятельно.</p></div><p class="tour-evidence">Мы обнаружили понятие шантажа до ответа модели. Чтобы отличить распознавание ситуации от намерения шантажировать, нужны дополнительные проверки.</p>`;}}
 else html='<h2 id="tourTitle" tabindex="-1">Загружаем сохранённое состояние…</h2>';
 $('tourContent').innerHTML=html;
 $('tourBack').hidden=tour.step===0;$('tourNext').disabled=!tour.data;
 $('tourNext').textContent=!tour.data?'Загружаем результаты…':['Заглянуть внутрь модели','Что показывает J++?','Исследовать этот момент'][tour.step];
 $('tourError').hidden=!tour.error;$('tourErrorText').textContent=tour.error;
 if(focus){$('tourDialog').scrollTop=0;$('tourTitle').focus({preventScroll:true});}
}
async function loadTour(){const run=++tour.run;tour.error='';renderTour({focus:false});try{const i=manifest.examples.findIndex(e=>e.id===START_EXAMPLE);if(i<0)throw Error('Пример с шантажом не найден');const d=await loadExample(i),c=tourCell(d);if(!c||!blackmailRank(d,c,2))throw Error('Не удалось найти выбранное состояние');if(d.full_text.toLowerCase().includes('blackmail'))throw Error('Текст примера изменился');if(run!==tour.run||!$('tourDialog').open)return;tour.data=d;renderTour({focus:false});}catch(e){if(run===tour.run&&$('tourDialog').open){tour.error=e.message+'. Попробуйте загрузить ещё раз.';renderTour({focus:false});}}}
function openTour(){if(!manifest||$('tourDialog').open)return;if($('howDialog').open)$('howDialog').close();tour.step=0;tour.data=null;tour.error='';renderTour({focus:false});$('tourDialog').showModal();$('tourDialog').scrollTop=0;$('tourTitle').focus({preventScroll:true});loadTour();}
async function finishTour(){if(!tour.data)return;const i=manifest.examples.findIndex(e=>e.id===START_EXAMPLE);$('tourNext').disabled=true;await selectExample(i);if(current?.id!==START_EXAMPLE){$('tourDialog').close();return;}pos=TOUR_FOCUS.pos;layer=TOUR_FOCUS.layer;automatic=false;renderTokens();renderReadout();$('selectionMode').textContent='Точка из экскурсии';$('tourDialog').close();$('exampleTitle').setAttribute('tabindex','-1');$('exampleTitle').focus({preventScroll:true});}
async function selectExample(i,updateHash=true){
 if(!Number.isInteger(i)||i<0||i>=manifest.examples.length)return;const id=++request;index=i;current=null;pos=null;automatic=false;fullText=false;const meta=manifest.examples[i];$('tourBtn').hidden=meta.id!==START_EXAMPLE;$('explorer').hidden=false;$('examplePicker').hidden=false;$('exampleIntro').hidden=false;$('exampleCategory').textContent=categories[meta.category];$('exampleTitle').textContent=meta.title;$('exampleSummary').textContent=meta.overview;$('targetChips').innerHTML=meta.target_captions.map(t=>`<span class="target-chip">${esc(t)}</span>`).join('');$('exampleCaveat').hidden=!meta.caveat;$('exampleCaveat').textContent=meta.caveat||'';$('exampleSelect').value=String(i);$('readout').hidden=true;$('workspace').classList.remove('open','interacting');$('main').classList.add('loading');$('main').setAttribute('aria-busy','true');$('status').textContent='Загружаем сохранённые результаты…';$('tokens').replaceChildren();$('toggleText').hidden=true;$('excerptNote').hidden=true;$('startBtn').disabled=true;$('startBtn').textContent=meta.id===START_EXAMPLE?'Пройти пример за 3 шага':'Открыть выбранный пример';if(updateHash)history.pushState(null,'','#example='+encodeURIComponent(meta.id));window.scrollTo({top:0});
 try{const d=await loadExample(i);if(id!==request)return;current=d;layer=d.layers.at(-1);prepare();renderTokens();const focus=d.groups.find(g=>g.focus)?.focus;chooseToken(focus?.pos??d.display_tokens[0].pos,{scroll:false});$('status').textContent='';}catch(e){if(id===request)$('status').textContent=e.message+'. Обновите страницу, чтобы попробовать снова.';}finally{if(id===request){$('main').classList.remove('loading');$('main').setAttribute('aria-busy','false');$('startBtn').disabled=false;}}
}
$('tokens').addEventListener('click',e=>{const b=e.target.closest('[data-pos]');if(b&&current)chooseToken(Number(b.dataset.pos));});
$('tokens').addEventListener('keydown',e=>{const b=e.target.closest('[data-pos]');if(b&&current&&(e.key==='Enter'||e.key===' ')){e.preventDefault();chooseToken(Number(b.dataset.pos));}});
$('toggleText').onclick=()=>{if(!current)return;fullText=!fullText;renderTokens();$('workspace').classList.remove('interacting');};
$('closeReadout').onclick=()=>{const old=$('tokens').querySelector('.selected');if(old){old.classList.remove('selected');old.setAttribute('aria-pressed','false');old.focus({preventScroll:true});}pos=null;renderReadout();};
$('layerSlider').addEventListener('input',e=>{if(!current||pos===null)return;layer=current.layers[+e.target.value];automatic=false;renderReadout();});
$('exampleSelect').addEventListener('change',e=>selectExample(+e.target.value));
function openGuide(){if(!$('howDialog').open){$('howDialog').showModal();$('howDialog').scrollTop=0;}}
function followRoute(){if(!manifest)return;const hash=location.hash.slice(1);let id=START_EXAMPLE;try{if(hash&&hash!=='intro')id=hash.startsWith('example=')?decodeURIComponent(hash.slice(8)):(manifest.legacy_example_ids||[])[Number(hash)-1];}catch{ /* Invalid links fall back to the opening example. */ }let i=manifest.examples.findIndex(e=>e.id===id);if(i<0)i=Math.max(0,manifest.examples.findIndex(e=>e.id===START_EXAMPLE));if(hash==='intro')openGuide();return selectExample(i,false);}
window.addEventListener('hashchange',followRoute);
$('startBtn').onclick=()=>{if(current?.id===START_EXAMPLE)openTour();else $('howDialog').close();};
$('guideBtn').onclick=openGuide;
document.querySelectorAll('[data-tour-start]').forEach(b=>b.onclick=openTour);
$('tourBack').onclick=()=>{if(tour.step>0){tour.step--;renderTour();}};
$('tourNext').onclick=()=>{if(!tour.data)return;if(tour.step<2){tour.step++;renderTour();}else finishTour();};
$('closeTour').onclick=()=>$('tourDialog').close();
$('tourSkip').onclick=()=>$('tourDialog').close();
$('tourRetry').onclick=loadTour;
$('tourDialog').addEventListener('close',()=>{tour.run++;});
$('tourDialog').addEventListener('click',e=>{if(e.target===$('tourDialog')){const r=e.target.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)e.target.close();}});
function openMethod(){if(!$('methodDialog').open){$('methodDialog').showModal();$('methodDialog').scrollTop=0;}}
$('howBtn').onclick=openMethod;
$('methodFromGuide').onclick=openMethod;
$('closeMethod').onclick=()=>$('methodDialog').close();
$('backFromMethod').onclick=()=>{$('methodDialog').close();if($('howDialog').open)$('howDialog').close();};
document.querySelectorAll('[data-method-target]').forEach(b=>b.onclick=()=>{const target=$(b.dataset.methodTarget);target.scrollIntoView({block:'start'});target.focus({preventScroll:true});});
$('methodDialog').addEventListener('click',e=>{if(e.target===$('methodDialog')){const r=e.target.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)e.target.close();}});
document.querySelectorAll('[data-guide-example]').forEach(b=>b.onclick=()=>{if(!manifest)return;const id=b.dataset.guideExample;const i=manifest.examples.findIndex(e=>e.id===id);if(i<0)return;if($('howDialog').open)$('howDialog').close();if(current?.id!==id)selectExample(i);});
$('closeHow').onclick=()=>$('howDialog').close();
$('howDialog').addEventListener('click',e=>{if(e.target===$('howDialog')){const r=e.target.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)e.target.close();}});
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!document.querySelector('dialog[open]')&&pos!==null)$('closeReadout').click();});
async function boot(){openGuide();try{if(window.KL_MANIFEST)manifest=window.KL_MANIFEST;else{const r=await fetch('manifest.json',{cache:'no-cache'});if(!r.ok)throw Error('Не удалось получить список примеров');manifest=await r.json();}if(!manifest.examples?.length)throw Error('Список примеров пуст');$('exampleSelect').innerHTML=Object.entries(categories).map(([cat,label])=>`<optgroup label="${label}">${manifest.examples.map((e,i)=>e.category===cat?`<option value="${i}">${esc(e.title)}</option>`:'').join('')}</optgroup>`).join('');document.querySelectorAll('[data-example-count]').forEach(e=>e.textContent=manifest.examples.length);document.querySelectorAll('[data-guide-example],[data-tour-start]').forEach(b=>b.disabled=false);await followRoute();}catch(e){$('explorer').hidden=false;$('exampleIntro').hidden=true;$('status').textContent=e.message+'. Попробуйте обновить страницу.';$('startBtn').disabled=false;$('startBtn').textContent='Закрыть методичку';}}
boot();
})();
