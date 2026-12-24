# Working on Shovon's portfolio

These guidelines apply to this repository. Follow the owner's current request and keep unrelated changes out of the diff.

## What visitors should be able to do

- On the first screen, make Shovon's name, AIUB role, research focus and CV easy to find. Keep text and links readable over the drawn landscape.
- Show only the name Shovon in visible text and metadata. The full name appears in the structured data and the CV, so search engines can match the papers.
- Preserve the drawn sunrise and blue-hour scenes, readable typography and restrained motion. Check the actual composition after changing fonts or spacing.
- Use no brain MRI pictures on the page.
- Keep section anchors stable so links from papers, profiles and bookmarks continue to work. Preserve both viewing and downloading the CV.
- Use plain language around technical terms. Explain each result with its metric, dataset and conditions.

## How the files fit together

- `index.html` holds all content. `style.css` holds the design system.
- `js/scene.js` draws both landscapes and the mask patch. `js/story.js` moves the research dots. `js/main.js` runs the theme, menu, filters and copy button. `js/pointer.js` adds the mouse effects.

## Protect the research record

- Check changes to affiliations, authorship, dates, achievements and publication status against owner-provided evidence or the original source. Flag uncertainty. Never invent or silently upgrade a claim.
- Keep the paper label, filter status, venue, year and DOI consistent. When a result changes, check the research summary, projects, results table and associated paper together. Keep confidence intervals, units and sample sizes attached to the right experiment.
- In the research diagram, one dot is about 10,000 parameters in step 1 and one patient in step 2. Steps 4 and 5 are drawings and say so. Update the dots with the numbers beside them.
- Keep patient data and private files out of this public repository. The published CV leaves out the referees, because it would put their email addresses online.
- For profile edits, compare the visible text with the CV, structured data and sharing metadata. Preserve the canonical URL, site verification file, robots.txt, sitemap and .nojekyll.

## Build for the visitor's device

- Keep the site deployable as static files from the repository root. Prefer HTML for content, CSS for layout and small JavaScript modules for optional behavior. Keep tooling out of the visitor's download.
- Take colors, type sizes, spacing, radii and shadows from the variables at the top of `style.css`. Give every color a value in both themes. Newsreader is only for paper titles.
- Preserve useful content when JavaScript or fonts are unavailable. Animate only transform and opacity, start no endless animation, and show the finished state when reduced motion is on.
- Give images dimensions and lazy-load artwork below the first screen. Measure the impact of heavier media or new dependencies. Keep font licenses with the files.
- Use semantic links and buttons, visible focus and accurate accessible names. Keep controls usable by touch and keyboard. Aim for WCAG 2.2 AA. Check text contrast over the actual images.
- Keep the content security policy narrow. It allows the inline theme script by its hash, so changing that script means updating the hash in `index.html` and `404.html`. The site check prints the new one. Avoid disclosing visitor data to third parties. Never commit credentials, private correspondence or local test artifacts.

## Check the change

1. Inspect the current branch, diff and affected files. Preserve unrelated work. Use a focused fix and add a regression check when practical.
2. Run `node .github/check-site.mjs` with Node.js 20 or newer from the repository root. It checks local references, unused files, section targets, CV links, paper filters and counts, theme colors, metadata and script syntax. Independently verify new external destinations.
3. The GitHub Actions workflow runs Chrome at six sizes from 320 px to 4K in both themes and exercises the main controls. Open the pull request run's `portfolio-previews` artifact within seven days to inspect the images. Review the composition yourself. Width checks alone cannot catch text obscured by a background.
4. For visual or interaction changes, check the affected paths on a narrow phone, tablet and desktop. Include the 720 and 960 px layout transitions where relevant. Check zoom, clipping, text overlap, keyboard focus and console errors.
5. Exercise the features touched. For navigation, test Tab, Escape and deep links. For research, scroll the story in both directions and try each publication filter. For graphics, test both themes, reduced motion and a page without JavaScript.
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
