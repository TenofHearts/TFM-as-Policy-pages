# TFM as Policy — Project Page

Static academic project website for **TFM as Policy: Learning to Act in Context with Tabular Foundation Models**, adapted from the [Nerfies project page template](https://nerfies.github.io/) (Bulma + bundled local fonts, zero external CDN dependencies).

## Deploy to GitHub Pages

This directory is self-contained and ready to upload as its own GitHub repository:

```bash
cd tfm-as-policy-page
git init
git add .
git commit -m "Initial TFM as Policy project page"
git branch -M main
git remote add origin https://github.com/<your-org>/<your-repo>.git
git push -u origin main
```

Then open **Settings → Pages** in your GitHub repository and select **Deploy from a branch → `main` → `/ (root)`**. All asset paths are strictly relative and `.nojekyll` is included, so the site works on both root domains and repository subpaths.

## Adding the arXiv Link & Final BibTeX Later

1. **Paper button** (`index.html`, search for `arXiv link coming soon`): replace the disabled `<button>` with:
   ```html
   <a href="https://arxiv.org/abs/XXXX.XXXXX" class="external-link button is-normal is-rounded is-dark" target="_blank" rel="noopener">
     <span class="icon"><svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M6 2h8l5 5v15H6V2zm8 2v5h5l-5-5zM9 12v2h7v-2H9zm0 4v2h7v-2H9z"/></svg></span>
     <span>arXiv</span>
   </a>
   ```
2. **Resources list & BibTeX** (`index.html`, `#resources` section): update the `Paper / arXiv` list item, remove the `<span class="placeholder">arXiv ID pending</span>` badge, and paste the final BibTeX inside `<pre id="citation">`.

## Local Preview & Validation

Requires Node.js (no `npm install` needed):

```bash
node tools/check.mjs   # Verify links, datasets, demo files, and GitHub Pages size limits
node tools/serve.mjs   # Serve locally at http://127.0.0.1:4173 with MP4 byte-range seeking
```

## Structure

- `index.html`, `style.css`, `script.js`: main page, Nerfies/Bulma styling extensions, and interactive TFM backend toggles (Meta-World, 56-game Atari, Dual-System Collaboration, and Slay the Spire 2).
- `demos.js`, `demos-data.js`, `demos/`:
  - **Atari** (`demos/atari/`): 32 bit-exact single-trajectory evaluation replays reconstructed from the final TabPFN-3.5 and TabICLv2 runs.
  - **Meta-World** (`demos/metaworld/`): 50 manipulation task clips.
  - **Dual-System Collaboration** (`demos/dual-system/`): Pokémon, Catan, DoorKey, and Slay the Spire 2 demos.
- `assets/`: publication figures (`overview.png`, `atari-model-comparison.png`, `sts2-summary.png`, `sts2-progress.png`), downloadable CSV/JSON datasets, and `provenance.json`.
- `static/`: bundled Bulma CSS, Nerfies CSS, and Google Sans / Noto Sans / Castoro fonts.

## Template Attribution

Adapted from the [Nerfies project page](https://github.com/nerfies/nerfies.github.io) (CC BY-SA 4.0). Keep the footer attribution and `THIRD_PARTY_NOTICES.md`.
