# Ranker

A minimalist, client-side bias sorter for ranking any list of options.

- Paste one option per line. Blank lines and exact duplicate entries are removed. Every new ranking shuffles the options with Fisher–Yates. The original entered list is preserved, and the shuffled order stays fixed when resuming saved sessions.
- **Precise ranking** uses Ford–Johnson merge-insertion sort to reduce comparison count. Choose the preferred option or either draw button; tied items share a competition rank, e.g. 1, 1, 3.
- **Quick ranking** first assigns each option to Love, Like, Neutral or Dislike. Choose which tiers to refine with Ford–Johnson; leave other tiers tied.
- Comparison estimates are sampled ranges from possible strict choices and can change as decisions are made. Draws may shorten a session. The initial quick-mode range is conditional on tier sizes; tier assignments are counted separately from pairwise comparisons.
- Arrow keys in comparisons: left/right to choose, up for I like both, down for No opinion. Tier assignment: 1/Up = Love, 2/Right = Like, 3/Left = Neutral, 4/Down = Dislike.
- Progress and the last undo snapshot are saved to local storage in the current browser. No account or server is needed. Existing version 1 input lists are carried forward, but a ranking made with the old algorithm must be restarted.
- Copy results, undo the last step, or start over.

## Run locally

Open `index.html` directly, or serve this directory with `python -m http.server 8000`.

Run `node test.cjs` to verify the algorithm and estimates.

## Deployment

GitHub Pages publishes the root of `main` at https://timpham622.github.io/ranker/.
