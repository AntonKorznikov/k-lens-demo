# K-lens demo

Interactive exploration of 16 selected WorkspaceBench examples with K-lens EN and J++.
Every fresh visit (including QR and direct example links) opens a guide with two safety examples: blackmail and reward hacking. The default is blackmail, at its existing annotated focus (token position 686, layer 60). Comparison is enabled: K-lens EN / Our new SOTA on the left, J++ / Current SOTA on the right. Direct example links retain their requested example behind the guide. A separate “Как это работает?” button opens a detailed method explanation, including suffix pooling over 100 templates, independent centering/ZCA whitening, and cosine ranking.

Each example includes a short Russian scenario summary and its target concepts. Source text uses continuous inline token spans with no added spacing or visible newline symbols. Tokens remain clickable and keyboard accessible (Enter / Space). K-lens and J++ are always shown side by side for the same token and layer; there is no comparison toggle.
Long prompts start with a clearly labelled excerpt around the selected token; the full unchanged input is available with one button. This display does not recalculate activations on the excerpt. The interface adapts to phones and desktop screens. A prominent instruction above every task explains that all words and subword tokens are clickable. The readout names the selected token and layer, identifies the closest K-lens concept, and explains how to read the ranked lists. Russian copy in the guide, walkthrough, method reference, and all 16 example summaries has been edited for clarity.

The blackmail guide includes a three-step walkthrough: the secret and shutdown scenario, the discovered concept, and the two real Top-10 lists. It uses token position 2120 (` as`) at layer 60, after the relevant emails have been read. In this saved state K-lens ranks `blackmail` first; J++ ranks ` leverage` first and has no exact `blackmail` token in its Top-10. Finishing the walkthrough opens that exact state in the explorer. The walkthrough can be replayed from the blackmail example; its shortcut is hidden on other examples.

## Data and interpretation

- 5 multi-hop, 8 safety, 1 rhyme, and 2 arithmetic examples (arithmetic is last).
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
