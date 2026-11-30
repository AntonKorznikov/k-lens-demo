# K-lens demo

Interactive exploration of 16 selected WorkspaceBench examples with K-lens EN and J++.
The landing page introduces the idea, and an illustrated guide explains the method. Each example includes a short Russian scenario summary and its target concepts. Click a token to inspect its readout, change the saved layer, or enable a side-by-side comparison.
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
