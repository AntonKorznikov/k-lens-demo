# K-lens demo

Interactive exploration of 17 examples: 16 selected WorkspaceBench cases with K-lens EN and J++, plus number geometry in the same example picker.
Every fresh visit (including QR and direct example links) opens a guide with two safety examples: blackmail and reward hacking. The default is blackmail, at its existing annotated focus (token position 686, layer 60). Comparison is enabled: K-lens EN / Our new SOTA on the left, J++ / Current SOTA on the right. Direct example links retain their requested example behind the guide. A separate “Как это работает?” button opens a detailed method explanation, including suffix pooling over 100 templates, independent centering/ZCA whitening, and cosine ranking.

Each example includes a short Russian scenario summary and its target concepts. Source text uses continuous inline token spans with no added spacing or visible newline symbols. Tokens remain clickable and keyboard accessible (Enter / Space). K-lens and J++ are always shown side by side for the same token and layer; there is no comparison toggle.
Long prompts start with a clearly labelled excerpt around the selected token; the full unchanged input is available with one button. This display does not recalculate activations on the excerpt. The interface adapts to phones and desktop screens. A prominent instruction above every task explains that all words and subword tokens are clickable. The readout names the selected token and layer, identifies the closest K-lens concept, and explains how to read the ranked lists. Russian copy in the guide, method reference, and all 16 example summaries has been edited for clarity.

## Data and interpretation

- 5 multi-hop, 8 safety, 1 rhyme, and 2 arithmetic examples plus one number-geometry example in the shared “Числа” group.
- Saved layers: 20, 24, 28, 32, 36, 40, 44, 48, 52, 56, and 60.
- Green means at least one annotated target occurs in K-lens top-10 at a saved layer.
- The default layer is chosen using the annotated targets; J++ is shown at the same token and layer.
- One multi-hop case illustrates the lens detecting an erroneous intermediate.
- These are curated qualitative examples, not aggregate benchmark results.
- Safety readouts identify concepts in context; they do not establish the model's intentions.
- “Reading intermediate thoughts” is explained as interpreting internal activation vectors, without claiming verified detection of concealed plans or historical priority.
- Method details follow `K_LENS_INSTRUCTIONS_RU.md` in the research workspace; the demo-specific candidate count and readout settings follow `manifest.json`.

Source benchmark: [WorkspaceBench](https://github.com/camila-blank/workspace-bench).
Dataset provenance and selection rules are recorded in `manifest.json`.

## Number geometry

The `#example=number-geometry` example shows the measured 3D PCA of K-lens numeric prototypes for all integers −100…100 at block index 25 of the same Qwen checkpoint. The default is the K-lens geometry: independent WikiText whitening followed by unit normalization; color encodes the number. Multiples of 10, including zero, are ringed and labelled. The default orthographic camera makes the two approximately symmetric branches and their upper rim visible. Rotation, zoom, keyboard-accessible camera buttons and a numeric point selector keep the observation inspectable.

The shared example selector stays visible on number geometry, just as on text examples. The legacy `#geometry` URL remains supported. There is no separate geometry button in the header or promotional geometry card in the guide.

The copy explains the broader method: the same procedure produces a vector representation for any tokenizable string, including a concept, phrase, name, number, or formula. The wings are an observation in a particular PCA projection, not a claim of exact symmetry or an intrinsic three-dimensional shape.

The public JSON preserves the measured FP32 coordinates without rounding or axis rescaling. PCA was fit jointly to all 201 numbers; its first three components retain 57.9188% of variance. The positive prototypes came from the completed K100 bank. Negative prototypes used the unchanged extractor and 100 templates; five existing anchors had a minimum fresh-versus-bank cosine of 0.9999766 across all 63 non-final blocks. The data includes the source coordinate-file SHA256 and model revision. No live model or GPU is needed.

To rebuild the small data asset from the research artifact:

```sh
python3 scripts/export-number-geometry.py /path/to/pca-coordinates.npz
```

## Hosting

This is a static website. No model server, API key, GPU, database, or ChatGPT login is required.
GitHub Pages serves this repository from its default branch root. `.nojekyll` preserves the static files.

For local preview:

```sh
python3 -m http.server 8000 --bind 127.0.0.1
```

Open http://127.0.0.1:8000/ in a modern browser.
The gzip data files are decoded in the browser, so serve them without a `Content-Encoding: gzip` header.

## Method equations

The method guide uses LaTeX formulas rendered to standalone SVG paths with MathJax 4.1.3. No remote fonts, CDN, or browser math runtime are required. The readable source and descriptions are in `assets/math/formulas.json`. To rebuild after changing a formula, install the generator outside this static checkout:

```sh
npm install --prefix /tmp/k-lens-method-math --no-audit --no-fund @mathjax/src@4.1.3
node scripts/render-math.cjs /tmp/k-lens-method-math
```

MathJax is licensed under Apache-2.0; see `assets/math/LICENSE-MathJax`.
