"""Export measured K-lens PCA coordinates for the public layer-25 example."""
import argparse
import hashlib
import json
from pathlib import Path
import numpy as np
p=argparse.ArgumentParser();p.add_argument('source',type=Path);p.add_argument('--output',type=Path,default=Path(__file__).resolve().parents[1]);a=p.parse_args()
z=np.load(a.source);numbers=z['signed_numbers'];xyz=z['signed_coordinates'][2,25];ev=z['signed_variance'][2,25]
assert np.array_equal(numbers,np.arange(-100,101)) and xyz.shape==(201,3) and np.isfinite(xyz).all()
data=dict(version=1,model='Qwen3.6-27B',revision='6a9e13bd6fc8f0983b9b99948120bc37f49c13e9',
 layer=25,range=[-100,100],K=100,pool='last_mean',geometry='whitened_unit',
 pca=dict(components=3,explained_variance=ev.tolist(),fit='Exact centered covariance PCA in FP64 on all 201 numbers jointly; original axes and signs retained'),
 points=[dict(number=int(n),xyz=row.tolist()) for n,row in zip(numbers,xyz)],
 source_sha256=hashlib.sha256(a.source.read_bytes()).hexdigest(),
 extraction='Original K-lens: 100 templates, suffix mean, template mean, independent WikiText whitening, unit norm',
 negative_labels='ASCII minus, e.g. -42; 100 newly collected negative prototypes with validated bank anchors',
 anchor_min_cosine=0.999976634979248,highlight=dict(modulus=10,includes_zero=True))
content=json.dumps(data,ensure_ascii=False,separators=(',',':'))+'\n';stamp=hashlib.sha256(content.encode()).hexdigest()[:12]
dest=a.output/'data'/f'number-geometry-layer-25-{stamp}.json';dest.write_text(content)
assert np.array_equal(np.array([p['xyz'] for p in json.loads(content)['points']],dtype=np.float32),xyz)
print(dest.name)
