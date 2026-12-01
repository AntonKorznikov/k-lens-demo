// Usage: node scripts/render-math.cjs /path/to/temporary/mathjax-install
// npm install --prefix /path/to/temporary/mathjax-install @mathjax/src@4.1.3
const fs = require('node:fs');
const path = require('node:path');
const {createRequire} = require('node:module');
const load = createRequire(path.resolve(process.argv[2] || '.', 'package.json'));
const {mathjax} = load('@mathjax/src/js/mathjax.js');
const {TeX} = load('@mathjax/src/js/input/tex.js');
const {SVG} = load('@mathjax/src/js/output/svg.js');
const {liteAdaptor} = load('@mathjax/src/js/adaptors/liteAdaptor.js');
const {RegisterHTMLHandler} = load('@mathjax/src/js/handlers/html.js');
load('@mathjax/src/js/util/asyncLoad/node.js');
load('@mathjax/src/js/input/tex/base/BaseConfiguration.js');
load('@mathjax/src/js/input/tex/ams/AmsConfiguration.js');
load('@mathjax/src/js/input/tex/newcommand/NewcommandConfiguration.js');
load('@mathjax/src/js/input/tex/boldsymbol/BoldsymbolConfiguration.js');
const adaptor = liteAdaptor({fontSize: 20});
RegisterHTMLHandler(adaptor);
const tex = new TeX({packages: ['base', 'ams', 'newcommand', 'boldsymbol'], formatError(_jax, err) {throw err;}});
const doc = mathjax.document('', {InputJax: tex, OutputJax: new SVG({fontCache: 'local'})});
const root = path.resolve(__dirname, '../assets/math');
const formulas = JSON.parse(fs.readFileSync(path.join(root, 'formulas.json'), 'utf8'));
const escape = s => s.replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
(async () => {
  for (const f of formulas) {
    const node = await doc.convertPromise(f.tex, {display: true, em: 20, ex: 10, containerWidth: 960});
    const container = adaptor.outerHTML(node);
    let svg = container.slice(container.indexOf('<svg'), container.indexOf('</svg>') + 6);
    if (!svg || svg.includes('data-mjx-error')) throw Error('Failed to typeset ' + f.id);
    svg = svg.replace(/role="img"/, '').replace(/aria-labelledby="[^"]*"/, '');
    // Keep a consistent 24px mathematical em across formulas. CSS only scales
    // an equation down when it is wider than the available mobile space.
    svg = svg.replace(/(width|height)="([\d.]+)ex"/g, (_, dimension, size) => `${dimension}="${(Number(size)*12).toFixed(2)}"`);
    svg = svg.replace(/<svg /, '<svg role="img" aria-labelledby="title" color="#173e2e" ');
    svg = svg.replace(/(<svg[^>]*>)/, '$1<title id="title">' + escape(f.alt) + '</title>');
    fs.writeFileSync(path.join(root, f.id + '.svg'), svg + '\n');
    console.log(f.id + ': ' + Buffer.byteLength(svg) + ' bytes');
  }
})().catch(err => {console.error(err); process.exitCode = 1;});
