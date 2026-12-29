# ScienceDiscovery website

The public website at <https://sciencediscovery-ai.com/> has a homepage with a product screen recording, a download panel, and the four headline capabilities, plus bilingual user documentation with full-text search and the installation guide.

| Page | Source |
|---|---|
| Home (screen recording, download panel, four capabilities) | `site/build.mjs`, `site/src/site.css`, `site/src/media/ScienceDiscovery.mp4` |
| Documentation (with search, including the installation guide) | rendered from the product repository's `docs/en` and `docs/zh` |
| Download panel (Windows, macOS, Linux) | `release.json` |

English is at the root and Chinese under `/zh/`. Light and dark themes follow the system setting and can be toggled from the top bar.

## Develop and preview

Use Node.js 22.19 or later:

```sh
npm ci
npm run build   # fetches docs if needed, builds dist/, validates links, anchors and images
npm run serve   # http://127.0.0.1:4173/ (refuses to pick another port)
```

`npm run dev` rebuilds and then serves. There is no runtime dependency on a CDN or an API.

### Homepage video

The recording is the hero's second panel and starts on its own: `autoplay muted loop playsinline`. Clicking it opens a dialog with the same video and native controls so a visitor can turn the sound on. Safari and Chrome only autoplay muted video, so the `muted` attribute is load-bearing, not cosmetic. The file lives in `site/src/media/` and is copied to `dist/media/`; replace `ScienceDiscovery.mp4` to update the recording.

### Feature screenshots

The four capability sections use `site/src/media/landing/feature-{1..4}-{light,dark}.webp`; English pages use the matching `-en` files. Each file is a 1780×940 export. The page language chooses the base or `-en` set, and the theme toggle chooses light or dark. Replace the files in place; no markup change is needed. The current exports reuse the original background gradients and window-frame styling while refreshing the interface content inside each window.

Typography puts the Chinese system fonts first — PingFang SC, HarmonyOS Sans SC, Microsoft YaHei — on every page, including headings, with the bundled Manrope and Source Serif 4 webfonts kept as fallbacks for machines without them.

### Search

The build writes `search-index.json` (English) and `zh/search-index.json` from the rendered documentation, split by heading. `site/src/site.js` loads it on first use and ranks results in the browser. Open it with the top-bar button, `Ctrl/⌘ K`, or `/`.

## Documentation source

`docs/` is a committed symlink to `sciencediscovery/docs`, a shallow sparse checkout of the [product repository](https://github.com/openJiuwen-ai/sciencediscovery) (`main`). The website renders the product's own `docs/en` and `docs/zh` and serves their `docs/images` and `docs/examples` assets; nothing is copied or pinned here, so edit documentation upstream only.

- Locally, `npm run build` clones the checkout when it is missing. Run `npm run fetch:docs` to fast-forward it to the latest `main`. The checkout is git-ignored.
- In CI, `pages.yml` checks the product repository out next to this one. It also runs every six hours, so upstream documentation changes reach the preview site without a commit here.
- Links that leave the docs tree become links into the product repository. A page that exists in only one language is shown in the other with a notice.

The website owns `site/`, `scripts/`, `release.json`, and the workflow. The documentation sidebar and its reading order are driven by the four product-owned groups in `DOC_GROUPS` in `site/build.mjs`; `developer-docs` is built and linked from the core pages but hidden from the sidebar and index (`DOC_HIDDEN_GROUPS`). New pages in an existing group appear automatically after the curated pages. Because the documentation is not pinned, a renamed upstream page can drop a curated sidebar entry or break a link or anchor: `npm run build` fails on missing links, anchors and local assets, so the scheduled deployment simply keeps the previous site until this repository is fixed.

## Releases

`release.json` pins the download panel to [0.4.4](https://github.com/openJiuwen-ai/sciencediscovery/releases/tag/v0.4.4), with the Windows x64 installer, macOS ARM64 unsigned DMG, and Linux x86_64 and aarch64 binaries hosted on Huawei Cloud OBS, each with its SHA256 checksum. The homepage matches entries to a platform card by `name`; to add a build, add an entry with `arch`, `name`, `url`, and `sha256`. Product documentation is rendered from `main` and can describe changes after that release.

## Publishing

`pages.yml` builds the site for pushes to `main` and `preview`, pull requests, manual runs, and every six hours. Only the `preview` branch (and scheduled documentation refreshes) deploys to GitHub Pages at <https://sciencediscovery.github.io/>, which serves as the preview site. Pushes to `main` keep production at <https://sciencediscovery-ai.com/> up to date through the repository's deployment hook; the workflow's main-branch run only builds and checks the site. Pull requests run the build and link checks without deploying. Select **GitHub Actions** as the Pages source.

Preview deployments set `PREVIEW_SITE=1`, which adds a notice banner linking to the official site on every page. The production build does not set it, so the official site is unchanged. Run `PREVIEW_SITE=1 npm run build` locally to preview the banner.

## License

[Apache License 2.0](LICENSE).
