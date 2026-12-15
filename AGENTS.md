# Working on Shovon's portfolio

These guidelines apply to this repository. Follow the owner's current request and keep unrelated changes out of the diff.

## What visitors should be able to do

- On the first screen, make Shovon's name, AIUB role, research focus and CV easy to find. Keep the mobile text and buttons clear of the tree.
- Preserve the photorealistic sunrise and blue-hour scenes, readable typography and restrained motion. Check the actual composition after changing crops, fonts or spacing.
- Keep section anchors stable so links from papers, profiles and bookmarks continue to work. Preserve both viewing and downloading the CV.
- Use plain language around technical terms. Explain each result with its metric, dataset and conditions.

## Protect the research record

- Check changes to affiliations, authorship, dates, achievements and publication status against owner-provided evidence or the original source. Flag uncertainty. Never invent or silently upgrade a claim.
- Keep the paper label, filter status, venue, year and DOI consistent. When a result changes, check the research summary, projects, results table and associated paper together. Keep confidence intervals, units and sample sizes attached to the right experiment.
- Label the MRI demonstration as synthetic. Keep patient data and private files out of this public repository.
- For profile edits, compare the visible text with the CV, structured data and sharing metadata. Preserve the canonical URL, site verification file, robots.txt, sitemap and .nojekyll.

## Build for the visitor's device

- Keep the site deployable as static files from the repository root. Prefer HTML for content, CSS for layout and small JavaScript modules for optional behavior. Keep tooling out of the visitor's download.
- Preserve useful content when JavaScript, fonts or WebGL are unavailable. Keep the lake image visible during startup. Respect reduced motion, provide pause and resume, and stop animation when hidden or offscreen.
- Give images dimensions, prioritize the first visible image and lazy-load below-the-fold artwork. Measure the impact of heavier media or new dependencies. Keep font licenses with the files.
- Use semantic links and buttons, visible focus and accurate accessible names. Keep controls usable by touch and keyboard. Aim for WCAG 2.2 AA. Check text contrast over the actual images.
- Keep the content security policy narrow. Avoid disclosing visitor data to third parties. Never commit credentials, private correspondence or local test artifacts.

## Check the change

1. Inspect the current branch, diff and affected files. Preserve unrelated work. Use a focused fix and add a regression check when practical.
2. Run `node .github/check-site.mjs` with Node.js 20 or newer from the repository root. It checks local references, section targets, CV links, paper filters, metadata and script syntax. Independently verify new external destinations.
3. The GitHub Actions workflow runs Chrome with reduced motion at four sizes and exercises the main controls. Open the pull request run's `portfolio-previews` artifact within seven days to inspect the images. Review the composition yourself. Width checks alone cannot catch text obscured by a background.
4. For visual or interaction changes, check the affected paths on a narrow phone, tablet and desktop. Include the 700, 900 and 940 px layout transitions where relevant. Check zoom, clipping, text overlap, keyboard focus and console errors.
5. Exercise the features touched. For navigation, test Tab, Escape and deep links. For research, switch FLAIR off and on and try each publication filter. For graphics, test pause, reduced motion and the static fallback.
6. Explain what changed, what was tested and any unverified behavior. Keep screenshots of visual changes with the review when available.

### Reproduce the browser check

Use a clean checkout with Chrome, Node.js and Python 3. From the root, run the following commands. The package is for tests only.

```sh
npm install --ignore-scripts --no-audit --no-fund --no-save --no-package-lock playwright-core@1.57.0
python3 -m http.server 4173 --bind 127.0.0.1
```

In another terminal at the root, run `node .github/check-browser.mjs`. Keep `node_modules/` and `screenshots/` out of commits.

## Release

Merging into main publishes to GitHub Pages. For a release, compare the tested revision with the proposed merge and keep a record of the prior revision. Verify the Pages deployment for the merged commit, then check the public page and affected assets if reachable. Distinguish deployment success from a browser check. If a release breaks the site, prefer a focused revert that preserves later work.
