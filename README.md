# Ranker

A minimalist, client-side bias sorter for ranking any list of options using interactive bottom-up merge sort.

- Paste one option per line. Blank lines and exact duplicate entries are removed.
- Choose the preferred option or either draw button. Both draw buttons have the same effect: they merge the two tied groups. Tied items share their competition rank, e.g. 1, 1, 3.
- Arrow keys: left/right to choose, up for I like both, down for No opinion.
- Progress is saved to local storage in the current browser. No account or server is needed.
- Undo the last comparison, copy results, or start over.

## Run locally

Open `index.html` directly, or serve this directory with `python -m http.server 8000`.

## Deploy to GitHub Pages

In Settings → Pages, choose Deploy from a branch, select `main` and `/ (root)`, then Save. The project site will be available at `https://timpham622.github.io/ranker/` once GitHub finishes building it.

Progress is calculated from the share of merge-pass work processed, rather than a fixed count of future comparisons. Results reflect the decisions given; contradictory preference choices may violate a globally consistent order, as with any comparator-based sort.
