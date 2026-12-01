# K-lens demo

Interactive exploration of 16 selected WorkspaceBench examples with K-lens EN and J++.
Every fresh visit (including QR and direct example links) opens a guide explaining the motivation, method, and controls. The default example is Vermeer, with the `with` token selected at layer 40 and comparison enabled: K-lens EN / Our new SOTA on the left, J++ / Current SOTA on the right. Direct example links retain their requested example behind the guide.

Each example includes a short Russian scenario summary and its target concepts. Source text uses continuous inline token spans with no added spacing or visible newline symbols. Tokens remain clickable and keyboard accessible (Enter / Space). The comparison also opens automatically when switching examples.
The interface adapts to phones and desktop screens.

## Data and interpretation

- 5 multi-hop, 8 safety, 1 rhyme, and 2 arithmetic examples (arithmetic is last).
- Saved layers: 20, 24, 28, 32, 36, 40, 44, 48, 52, 56, and 60.
- Green means at least one annotated target occurs in K-lens top-10 at a saved layer.
- The default layer is chosen using the annotated targets; J++ is shown at the same token and layer.
- One multi-hop case illustrates the lens detecting an erroneous intermediate.
- These are curated qualitative examples, not aggregate benchmark results.
- Safety readouts identify concepts in context; they do not establish the model's intentions.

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
