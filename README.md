# naykun · Personal homepage

A customizable static homepage built with Astro. Inspired by the information structure of https://wenhaochai.com/; personal content remains naykun's own.

## Local development

Use Node.js 22.23.4+ (Node 22 LTS recommended).

```sh
npm ci
npm run dev
```

Open the Local URL printed by Astro. `npm run build` generates `dist/`; `npm run preview` previews the production build.

## Customize

| What | Where |
| --- | --- |
| Name, bilingual introduction and social links | `src/data/site.ts` → `site` |
| Homepage section order | `src/data/site.ts` → `site.sections` |
| Bilingual industry and education entries | `src/data/background.ts` |
| Experience layout | `src/components/Background.astro` |
| GitHub login, pins and star counts | `src/data/github-pins.json` |
| Bilingual project captions and icon choices | `src/data/projects.ts` |
| Project layout and icons | `src/components/Projects.astro` |
| News and photos | `src/data/site.ts` → respective arrays |
| Colors, fonts and width | `src/styles/theme.css` → `:root` |
| Profile layout | `src/components/Profile.astro` |
| Article list layout | `src/components/PostList.astro` |
| Header, footer and metadata | `src/layouts/Base.astro` |
| Homepage composition | `src/pages/index.astro` |
| Domain | `astro.config.mjs` → `site` |
| Public images | `public/` |

Empty projects/news/photos sections are hidden. Add real content to show them; no placeholder credentials or achievements are published. The default interface is English with a dark theme. Language and theme choices are stored locally. Use `T.astro` for bilingual labels. The original Chinese posts use English titles from `src/data/titles.json`. New Chinese posts can supply `titleEn` in frontmatter.

## GitHub projects

Selected projects follows the order of the [public pinned repositories](https://github.com/naykun). The Pages workflow syncs them before each deployment and runs at 00:17 and 12:17 UTC every day. It uses the built-in GitHub Actions token for the [pinnedItems query](https://docs.github.com/en/graphql/reference/users). The workflow builds the site without committing the snapshot back to Git. If the sync fails, the previous deployment stays live.

`npm run dev` refreshes the local snapshot on startup using the public profile and repository API. Run `npm run sync:github` to update it while editing. The script replaces the snapshot only after a complete response. Local development can continue offline and `npm run build` reads the saved data. No API calls are made in the visitor's browser.

New projects use their GitHub descriptions and a generic icon. Add an optional entry to `src/data/projects.ts` to customize the caption and artwork. An unpinned project disappears on the next sync, and its custom caption is kept for later use.

```ts
{ repo: 'owner/name', icon: 'layers', en: 'Short description.', zh: '项目简介。' }
```

## Institution marks

The Google Scholar, GitHub and X icons in `public/marks/` come from [Simple Icons v11](https://github.com/simple-icons/simple-icons/tree/11.15.0/icons).

The homepage uses local assets in `public/marks/`. CSS masks in `src/components/Background.astro` apply the theme color and show the initial M of the Momenta wordmark.

Sources include [Qwen](https://qwen.ai/favicon.ico), [StepFun](https://www.stepfun.com/step_favicon.svg), [Microsoft via Simple Icons](https://cdn.jsdelivr.net/npm/simple-icons@v11/icons/microsoft.svg), [Momenta](https://www.momenta.cn/images/Momenta_Logo.png) and [the Beihang University seal](https://www.urongda.com/images/normal/medium/beihang-university-logo-1024px.png).

## Visitor particles

The dev server keeps its own count in `.astro/visitors.txt`. The **+ Simulate visitor** button adds one local visit. Both the button and the local counter are excluded from the deployed site.

On `https://naykun.github.io`, [Abacus](https://abacus.jasoncameron.dev/) receives a shared site key. The browser sends no visitor identifier, cookies or referrer. Like any direct network request, it exposes the connecting IP address to the service. The footer shows the estimated number of browsers. Clearing site data, changing browsers or directly calling the public endpoint can increase the total. No individual visitor history is kept by the site.

The first visit reserves a local marker before incrementing the counter. A lost response may undercount a visit. Browsers without writable local storage only read the total. Visible pages check for changes every 90 seconds and keep their cached count if the service fails.

Each new arrival contributes three grains. The canvas retains the most recent 512 groups, fading the oldest 96. Only the last five arrivals in a large update animate from the light. Reduced motion skips the entrance.

## Particle artwork

The Home, Research and Notes routes opt into the same persistent canvas with `<Base flight>`. The `Flight.astro` component reserves the artwork's position on each page. The canvas stays behind the text and ignores pointer clicks.

- Edit the curves for the four home scenes and two section marks in `src/lib/imagery.ts`. The home sequence uses `matchCurrents` to pair nearby points within the fine thread, mist and body of each gesture. Particle identity follows these pairings across the end of the loop.
- In `src/lib/flight.ts`, `chapter` is the duration of one home scene in seconds and `journey` is the navigation duration in milliseconds. Navigation starts from the last rendered particle positions, even during another transition.
- A reduced-motion preference shows a static composition. Rendering pauses when the canvas leaves view or the document is hidden.

## Notes

Set `listed: false` in a post's frontmatter to remove it from the homepage, notes and topics while keeping its original URL. External [Qwen Research](https://qwen.ai/research) links are curated in `src/data/qwen-notes.ts`. They share the chronological list but link directly to the originals. Use dates from the research index in Beijing time.


Notes keeps the original `/blog.html` URL. Original posts stay in `_posts/`. Add Markdown named `YYYY-MM-DD-slug.md` with frontmatter:

```yaml
---
title: 'Article title'
date: 2026-12-06
tags: [Research, Notes]
---
```

Frontmatter dates determine URLs: `/YYYY/MM/DD/slug.html`. Spaces in filenames become hyphens. Existing article URLs, including their case, are retained. `/tags.html` is retained. Markdown code blocks, raw HTML and dollar-delimited LaTeX math are supported. Use `/post-assets/name.png` for article images in `public/post-assets/`. Existing repository-hosted article images are resolved to local copies at build time. Third-party remote article images still depend on their original hosts.

The old Jekyll files (`index.html`, `_layouts`, `_includes`, `_config.yml`, `dev`, `assets`, etc.) are kept for reference and rollback; Astro builds only `src/pages` and `public`. Edit the new source files, not the old Jekyll templates. Original theme attribution remains in `README.jekyll.md` and `LICENSE`.

## GitHub Pages

`.github/workflows/pages.yml` builds with npm and deploys `dist/` after a push to `master`, or a manual workflow run. In the GitHub repository, set **Settings → Pages → Source → GitHub Actions** before enabling deployment. The configured URL assumes the existing custom user-site address `https://naykun.github.io`; verify the actual Pages domain before publishing. For a project site served from a subpath, configure Astro `base` and update root-relative links/assets before deployment.

This redesign has only been prepared locally; no push or deployment has been performed.

## 学术部分

运行 `npm run sync:scholar` 可以从 [Google Scholar](https://scholar.google.com/citations?user=iq9o95wAAAAJ) 更新论文、引用总数、h-index、i10-index 和每篇论文的引用数。启动本地开发服务和 GitHub Pages 部署前会自动同步。浏览器读取静态页面，不请求 Scholar。

脚本会检查个人资料、指标、分页和论文条目，完整读取后才替换 `src/data/scholar.json`。如果 Scholar 限流、要求验证或返回不完整的页面，自动构建使用最近的有效快照，保留页面上的更新日期。GitHub Actions 用缓存保留上一次同步结果，缓存失效时使用仓库内的快照。

`src/data/publications.json` 保留人工核对的论文标题、作者、正式会议年份、缩写和直链。Research 在标题下显示 `summary.en` 和 `summary.zh` 中的一句话简介。新论文会自动列出，补写简介前只展示标题、发表信息和引用数据。同步不会覆盖人工撰写的简介。

页面按标题合并重复记录，单篇引用数取最高的一条，避免重复相加。总引用数取自个人资料。运行 `node --test scripts/*.test.mjs` 可检查同步逻辑。
