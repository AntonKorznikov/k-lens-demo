"""Publish measured years in 3D and static 2D concept plots, without manifold comparison images."""
import argparse,ast,hashlib,html,json,re
from pathlib import Path
import numpy as np
import matplotlib
matplotlib.use('Agg')
import matplotlib.pyplot as plt
from matplotlib.font_manager import FontProperties
p=argparse.ArgumentParser();p.add_argument('--research-root',type=Path,required=True);a=p.parse_args()
site=Path(__file__).resolve().parents[1];r=a.research_root;assets=site/'assets/geometry';assets.mkdir(exist_ok=True)
z=np.load(r/'years-3d-coordinates.npz');xyz=z['coordinates'][2,25];values=z['years'];ev=z['variance'][2,25]
assert np.array_equal(values,np.arange(1900,2000)) and xyz.shape==(100,3) and np.isfinite(xyz).all()
data=dict(version=1,model='Qwen3.6-27B',revision='6a9e13bd6fc8f0983b9b99948120bc37f49c13e9',layer=25,K=100,
    geometry='whitened_unit',pool='last_mean',range=[1900,1999],pca=dict(components=3,explained_variance=ev.tolist()),
    points=[dict(number=int(v),xyz=x.tolist()) for v,x in zip(values,xyz)],
    source_sha256=hashlib.sha256((r/'years-3d-coordinates.npz').read_bytes()).hexdigest(),
    labels='the year 1900 .. the year 1999',highlight=dict(modulus=10,includes_zero=False))
content=json.dumps(data,ensure_ascii=False,separators=(',',':'))+'\n';stamp=hashlib.sha256(content.encode()).hexdigest()[:12]
filename='data/year-geometry-layer-25-'+stamp+'.json';(site/filename).write_text(content)
assert np.array_equal(np.array([p['xyz'] for p in json.loads(content)['points']],dtype='<f4'),xyz)
js=site/'numbers.js';source=js.read_text();source=source.replace('__YEAR_GEOMETRY_FILE__',filename)
source=re.sub(r'data/year-geometry-layer-25-[a-f0-9]+\.json',filename,source);js.write_text(source)

raw=read=lambda p:json.loads(p.read_text());families=raw(r/'families.json');results=raw(r/'geometry-results.json')['results'];npz=np.load(r/'pca-coordinates.npz')
scope=dict(np=np,plt=plt,FontProperties=FontProperties,npz=npz,modes=['raw','whitened','whitened_unit'],layout_checks=[])
helper=r.parents[1]/'experiments/concept_geometry_20261202/report.py'
for n in ast.parse(helper.read_text()).body:
    if isinstance(n,ast.FunctionDef) and n.name in ['labels_for','panel','finish_labels']:exec(compile(ast.Module(body=[n],type_ignores=[]),'frozen_plot_helper','exec'),scope)
captions={
 'weekdays':'Дни недели располагаются по кругу в календарном порядке.',
 'months':'В круг включены все 12 месяцев, в том числе May.',
 'hours':'Часы в основном следуют суточному порядку. Некоторые точки смещены к центру.',
 'months_context':'Перед каждым названием добавлено «the month of», чтобы явно указать, что речь о месяце.',
 'weekdays_context':'Перед каждым названием добавлено уточнение «the weekday».',
 'seasons':'Четырёх точек недостаточно для убедительной статистической проверки цикла.',
 'directions':'Ровный компасный круг в этом опыте не получился.',
 'zodiac':'Есть частичное сходство с порядком знаков, но полного календарного круга здесь нет.',
 'solfege':'У коротких названий нот есть и другие значения. Музыкальный круг здесь не получился.',
 'rainbow':'Цвета показаны в порядке спектра. Этот порядок выражен слабее, чем у дней недели и месяцев.',
 'major_fifths':'Названия с sharp и flat образуют отдельные группы. Аккуратный квинтовый круг здесь не получился.',
 'minor_fifths':'Для минорных аккордов правильный квинтовый круг тоже не получился.'}
mode_titles={'raw':'сырые прототипы','whitened':'после whitening','whitened_unit':'whitening и нормировка'}
cards=[];records=[]
plt.rcParams.update({'font.family':'DejaVu Sans','font.size':11,'axes.spines.top':False,'axes.spines.right':False})
for fid in captions:
    f=next(f for f in families if f['id']==fid);best=next(c['best'] for c in results if c['id']==fid)
    fig,ax=plt.subplots(figsize=(6.3,6.1),layout='constrained');scope['panel'](ax,f,best['mode'],best['layer'],f['title']);scope['finish_labels'](fig)
    temp=assets/(fid+'.png');fig.savefig(temp,dpi=180);plt.close(fig);digest=hashlib.sha256(temp.read_bytes()).hexdigest()[:12]
    final=assets/(fid+'-'+digest+'.png');temp.rename(final);relative=str(final.relative_to(site));meta=f"Слой {best['layer']} · {mode_titles[best['mode']]} · 2D PCA"
    cards.append(f'<figure><a href="{relative}" target="_blank" rel="noopener" aria-label="Рассмотреть: {html.escape(f["title"])}"><img src="{relative}" width="1134" height="1098" loading="lazy" alt="{html.escape(f["title"])}: две главные компоненты векторов K-lens"></a><figcaption><h3>{html.escape(f["title"])}</h3><p>{captions[fid]}</p><p class="geometry-image-meta">{meta}</p></figcaption></figure>')
    records.append(dict(id=fid,image=relative,layer=best['layer'],geometry=best['mode'],coordinate_source_sha256=hashlib.sha256((r/'pca-coordinates.npz').read_bytes()).hexdigest()))
page=site/'index.html';text=page.read_text();gallery='<!-- CONCEPT_GALLERY -->'+''.join(cards)+'<!-- END_CONCEPT_GALLERY -->'
if '<!-- END_CONCEPT_GALLERY -->' in text:text=re.sub(r'<!-- CONCEPT_GALLERY -->.*?<!-- END_CONCEPT_GALLERY -->',lambda m:gallery,text,flags=re.S)
else:text=text.replace('<!-- CONCEPT_GALLERY -->',gallery)
text=text.replace('Здесь мы применили метод к числам, чтобы увидеть геометрию их представлений.','Здесь мы применили метод к числам, годам и другим наборам понятий, чтобы увидеть геометрию их представлений.');page.write_text(text)
(assets/'provenance.json').write_text(json.dumps(dict(version=1,model=data['model'],year_data=filename,year_source_sha256=data['source_sha256'],images=records,
    scope='Static first two PCs; best layers and processing selected by predeclared order score across63layers3geometries. UMAP, tSNE and Isomap are not included in the public demo.'),ensure_ascii=False,indent=2)+'\n')
print(json.dumps(dict(year_file=filename,images=len(cards),image_bytes=sum((site/c['image']).stat().st_size for c in records)),ensure_ascii=False))
