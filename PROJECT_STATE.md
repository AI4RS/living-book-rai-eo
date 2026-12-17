# PROJECT_STATE

## Executive Summary

The project is a deployed **Responsible AI (RAI) in Earth Observation (EO) Living Book** built with React + Vite and hosted on GitHub Pages.

The site is organized as **Home + Lifecycle + Principles + Applications + Simulator**:

- **Home** has the hero, then three sections: what Responsible AI in EO is, why it matters, how to read the book (entry cards for the three parts and the Simulator), who we are (the people behind the book, plus a line on contributing), and Supported by (the IADF logo).
- **Lifecycle** has a landing page and one chapter per lifecycle stage (seven stages, numbered).
- **Principles** has a landing page and one chapter per principle: Transparency, Fairness, Privacy, Robustness & security, Uncertainty & reliability, Sustainability (Green AI), Human oversight & agency, Accountability, Social impact. It replaces the former Lifecycle Questions page.
- **Applications** has a landing page and one chapter per application domain.

Each part is navigated with a left-side chapter list (Overview + chapters) instead of a row of sub-tabs; see **Navigation pattern**.
- **Simulator** (`#/simulator`) holds the Sen1Floods11 flood-map audit (U-Net vs. Otsu thresholding) (`labs/FloodAuditTab.jsx`): four steps (Overall score, Fairness, Uncertainty & reliability, Your decision) over a world map of the 11 flood regions. See Completed Tasks 22.

The book is currently an **outline**: each chapter is a Markdown file (`src/content/chapters/<part>/<id>.md`) whose sections all still read "To be written.", so every chapter page shows its section headings with placeholders and a draft banner. Contributors write chapters by editing those files and opening a pull request (see `CONTRIBUTING.md`). All earlier chapter content (cases, question guidance, application copy) was removed in the restructure and can be recovered from git history (last present at `abe84e6`). That includes the evidence-backed tree-mapping case built on Rizaldy et al. (2026), which was the book's only cited case.

The site uses a light, publication-style design: white background, one blue accent, sharp corners, serif headings, and theme tokens kept in one place.

---

## Architecture and Tech Stack

- **Frontend:** React 19, Vite 7, JavaScript (no TypeScript)
- **Styling:** Tailwind CSS with design tokens (see Visual design system) + a few CSS keyframe animations
- **Icons:** Lucide React
- **Routing:** hash-based, no router dependency (`src/lib/router.js`)
- **Chapter text:** Markdown files rendered with `marked` (no MDX); front matter read by a small built-in parser (`src/lib/chapterFile.js`), no YAML library.
- **Build/Deploy:** GitHub Actions (`.github/workflows/deploy.yml`): on every push to `main` (or a manual "Run workflow"), `npm ci` + `npm run build`, then `dist/` is published with `actions/deploy-pages`. Settings → Pages → Source is **GitHub Actions**. `npm run build` first runs the chapter check (`prebuild`).
- **Pull request check:** `.github/workflows/check.yml` runs `npm ci`, `npm run check:chapters` and `npm run build` on every pull request to `main`. It does not deploy.
- **Hosting:** GitHub Pages project site (`/living-book-rai-eo/`) at https://ai4rs.github.io/living-book-rai-eo/, repo https://github.com/ai4rs/living-book-rai-eo (moved to the ai4rs org, see Completed Tasks 10)
- **Local tooling:** Conda env (`rai-eo-node`) with Node.js 20 + npm

### Folder layout

```
src/
  App.jsx                 Shell: skip link, header, main nav, page banner, route switch;
                          PartPage = chapter list + landing page or chapter
  main.jsx
  index.css               Design tokens (CSS variables) and component classes
  config/navigation.js    Page names (working titles) and taglines, chapter ids, labels and
                          taglines (CHAPTERS), NUMBERED_PARTS, each part's chapter section
                          outline, readingOrder, hrefFor
  lib/
    router.js             useHashRoute() + parseHash()
    chapterFile.js        Front matter parser, section splitter, outline check (shared with
                          scripts/check-chapters.mjs, so no Vite-only code here)
    chapters.js           Loads every chapter file with import.meta.glob; loadChapter(part, id)
    markdown.js           Markdown to HTML (marked): ### -> h4, figure base path, external links
  content/
    chapters/<part>/<id>.md  One Markdown file per chapter (22): front matter + "##" sections
    parts.js              PART_INTROS: intro text and references for each part's landing page
    team.js               WHO_WE_ARE: title, intro, contribute line, people (Home "Who we are")
  components/             ChapterSection/ChapterHeader, ChapterNav (sidebar + mobile Chapters
                          disclosure), DraftBanner, PageBanner, TeamList,
                          HomeHero, BannerPattern, SiteFooter
  pages/
    Home.jsx              What it is / why it matters, entry cards, and Who we are
    PartLanding.jsx       The one landing page for Lifecycle, Principles and Applications
    ChapterPage.jsx       The one template for every chapter, ending with Previous / Next
  labs/
    FloodAuditTab.jsx     Simulator page (#/simulator): map, 4 steps, sources. React state only
    floodAuditData.js     Every number and label of that page, plus small pure helpers (pass
                          marks, problem tags, averages). Plain ES module, also used by scripts
    worldLand.js          Generated land outline (one SVG path); don't edit by hand
    floodAuditImages.json One entry per test / Bolivia image (103): id, region, lat, lon, iouUnet,
                          iouThresh (mean over 5 runs; null = no score). From results/*_chips.csv
tailwind.config.js        Maps token names to the CSS variables; border radius overridden to 0
public/figures/<part>/<id>/  Chapter figures (created when the first figure is added)
scripts/check-chapters.mjs   The chapter check (npm run check:chapters; also runs before build)
scripts/make-favicons.mjs    Generates favicon.ico and apple-touch-icon.png from public/favicon.svg
public/favicon.*, public/apple-touch-icon.png   Site icons
scripts/build-world-path.mjs Rebuilds labs/worldLand.js from Natural Earth 1:110m land (no packages)
scripts/check-flood-audit.mjs Asserts the Simulator's expected results (npm run check:flood-audit)
.github/                  deploy.yml, check.yml (PR check), pull_request_template.md,
                          ISSUE_TEMPLATE/chapter.md ("Write or improve a chapter")
CONTRIBUTING.md           Contributor guide: chapter table, what goes in each section, Markdown,
                          browser and local workflows
```

### Routes

`#/home` (also empty hash), `#/lifecycle`, `#/principles`, `#/applications` (part landing pages), `#/lifecycle/<id>`, `#/principles/<id>`, `#/applications/<id>` (chapters), `#/simulator`.
`parseHash` returns `{ page, chapter }`. A part without a chapter id, or with an unknown one, opens the part's landing page (`chapter: null`); unknown pages fall back to Home.

- Lifecycle: `plan-design`, `collect-process-data`, `build-use-model`, `verify-validate`, `deploy-use`, `operate-monitor`, `people-planet` (ids follow the NIST AI RMF stage names; the visible labels are EO-specific, see Content schema)
- Principles: `transparency`, `fairness`, `privacy`, `robustness-security`, `uncertainty-reliability`, `sustainability`, `human-oversight-agency`, `accountability`, `social-impact` (revised 2026-11-06, see Completed Tasks 15; `accountability` added back 2026-11-26, Completed Tasks 18; `energy-efficiency` renamed back to `sustainability` 2026-11-28, Completed Tasks 21)
- Applications: `agriculture`, `forests`, `hazards`, `urban-health`, `climate`, `security-infrastructure`

**Old links.** There are none. Earlier versions redirected retired ids (the former `#/questions/<id>` page, renamed principles, `#/applications/forests-climate`) through `PAGE_ALIASES` and `CHAPTER_ALIASES`; both were removed on 2026-11-26 since no outside links depended on them (Completed Tasks 19). A retired chapter id now opens its part's landing page, and a retired page id opens Home.

### Content schema

Structure, owned by the maintainers, lives in `config/navigation.js`. Chapter text, owned by contributors, lives in one Markdown file per chapter (see **Chapter files** below).

- `PAGES`: id, label, and the one-line `tagline` shown in the page banner and on the Home entry cards.
- `LIFECYCLE_CHAPTERS`, `PRINCIPLE_CHAPTERS`, `APPLICATION_CHAPTERS` (collected in `CHAPTERS`), in reading order: `{ id, label, tagline?, nist? }`. `tagline` shows as the lead under the chapter title and on the part's landing-page card (Lifecycle stages and principles have taglines; applications do not yet). Contributor credits moved to the chapter files' front matter; `content/contributors.js` and the `contributor` field were removed.
- **Lifecycle stages are EO-adapted labels over the seven NIST AI RMF 1.0 stages (Fig. 2).** Ids are unchanged from the NIST-named version, so routes did not change. Each stage's `nist` field holds the original NIST name, shown under the title as "NIST AI RMF stage: …":

  | id | Label | `nist` |
  |---|---|---|
  | `plan-design` | Define the EO problem | Plan & Design |
  | `collect-process-data` | Acquire imagery & reference data | Collect & Process Data |
  | `build-use-model` | Train & adapt models | Build & Use Model |
  | `verify-validate` | Validate across space & time | Verify & Validate |
  | `deploy-use` | Produce & deliver map products | Deploy & Use |
  | `operate-monitor` | Monitor & update | Operate & Monitor |
  | `people-planet` | People & planet | People & Planet (Use or Impacted by) |

- **Part landing pages:** `content/parts.js` (`PART_INTROS`, keyed by page id) holds each landing page's intro paragraphs and optional references. The Lifecycle intro's second paragraph says where the lifecycle comes from (NIST AI RMF 1.0 Fig. 2, adapted from the OECD Framework for the Classification of AI Systems, 2022; why NIST over ISO/IEC 22989 / 23894, the EU AI Act, the OECD AI Principles), followed by two references (doi:10.6028/NIST.AI.100-1, doi:10.1787/cb6d9eca-en). This replaced the former "Where this lifecycle comes from" box on the first stage page. The chapter list on each landing page comes from `CHAPTERS` in `config/navigation.js`.
- `CHAPTER_SECTIONS`: the section headings for each part, defined once and shared by every chapter of that part.
  - Lifecycle: What happens at this stage · Who is involved · Principles at this stage · In practice · Checklist
  - Principles: Opening · What it means in EO · Where it shows up in the lifecycle · Questions and how to address them · Cases · Checklist · References
  - Applications: Opening · Why it matters in this domain · Walk through the lifecycle · Principles most at stake · Cases · References

### Chapter files

- **Location:** `src/content/chapters/<part>/<chapter-id>.md`, one per chapter in `CHAPTERS` (22). Figures go in `public/figures/<part>/<chapter-id>/` and are written `![Alt](figures/<part>/<chapter-id>/name.png)`; `lib/markdown.js` prefixes `import.meta.env.BASE_URL`, so they load under `npm run dev` and on `/living-book-rai-eo/`.
- **Front matter** (parsed by `parseChapterFile` in `lib/chapterFile.js`). Every file ships with an empty contributor slot to fill in:

  ```md
  ---
  status: draft            # draft | ready; "ready" hides the draft banner
  contributors:
    - name:
      role:
  ---
  ```

  Only `status` and `contributors` (each with `name`, optional `role`) are read; other fields are ignored with a warning. The parser is forgiving, since people edit it in the browser: any indentation (or none, or tabs); empty slots are skipped; a new `name:` without `-` starts the next person; `contributors: Name (Role)` on one line is one person; `contributors: []` is none; `status` is case-insensitive; quotes and trailing `# comments` are allowed. It only errors on a missing or unclosed `---` block, a status other than draft or ready, or a non-`field: value` line outside the contributor list.
- **Body:** one `## ` heading per entry of the part's `CHAPTER_SECTIONS`, in order. Title, tagline and NIST note stay in `navigation.js`, not in the file.
- **How `ChapterPage` renders it:** `loadChapter(part, id)` (`lib/chapters.js`, `import.meta.glob(..., { query: "?raw", eager: true })`) parses the file and splits it at `## ` (outside code blocks). Each section is a `ChapterSection` with the heading as its section label. A body that is empty or exactly `To be written.` shows the muted placeholder; anything else is rendered by `marked` into a `.chapter-prose` div (styles in `index.css`, tokens only; `###` becomes h4; tables scroll in their own box; raw HTML is escaped; external links open in a new tab). Sections render in file order, including headings not in the outline. A missing file renders the full outline as placeholders. The draft banner shows unless `status: ready` (its "Only the section outline is in place." note only while every section is a placeholder). Contributors show under the title ("Contributor(s): name, role; …"). The page ends with "Edit this chapter on GitHub" (`EXTERNAL_LINKS.github` + `/edit/main/` + the file path), then Previous / Next.
- **Check:** `scripts/check-chapters.mjs` (`npm run check:chapters`, also `prebuild`). **Errors** (exit 1, so build and the PR check fail): a `.md` file that matches no chapter, or broken front matter (missing or unclosed block, bad `status`, malformed contributor lines, a contributor without a name). **Warnings**: a chapter with no file, headings not in the outline, missing, duplicated or out-of-order outline headings, and text before the first `##`. Every message names the file and says how to fix it.

### Visual design system

- **Branding:** only the IEEE GRSS IADF logo (`src/assets/IADF.webp`), shown once in a "Supported by" section at the end of Home and linking to the IADF page on grss-ieee.org (added 2026-12-17 with permission). No logos or names in the header, hero, footer or chapters. All other GRSS / IADF identification was removed on 2026-10-26 and the WG-RAI credit on 2026-11-06; the earlier wording and `src/assets/grss-logo.svg` are in git history.
- **Layout:**
  - **Header (all pages):** white bar with the serif bold site title and a muted description line ("by lifecycle stage, by principle, or by application area"; hidden on phone). The title links Home. The main nav sits below. A "Skip to content" link appears on keyboard focus and moves focus to `<main>` (it does not change the hash route).
  - **Home hero:** full-width accent band (`components/HomeHero.jsx`). It has an eyebrow, serif H1, lead, four square buttons (Lifecycle, Principles, Applications, Simulator; the first is filled), and the decorative pixel mosaic (see Banner motif).
  - **Page banner (all other pages):** a slim accent band (`components/PageBanner.jsx`) under the header, showing the page `label` and its `tagline` from `config/navigation.js`, with the same pixel mosaic. Every page therefore has white header → blue band → content; Home's band is the tall hero.
  - **Banner motif: pixel mosaic** (`components/BannerPattern.jsx`, replaced the GRSS-style dotted ellipse on 2026-12-07). A zoomed-in raster tile: square 22px cells with 2px gaps, sharp corners, `#D8E8F8` at four opacities (0.08 / 0.16 / 0.26 / 0.38) picked from smooth seeded value noise so neighbouring cells correlate like imagery, about 2.5% brighter highlight cells (0.55) and a few empty no-data cells. Inline SVG of `<rect>`s, `aria-hidden`, absolutely positioned on the right behind the text (text container `relative z-10`), anchored at the right edge and vertically centered, so short banners show a thinner slice at the same cell size. It covers the right 45% of the banner and thins out toward the left (cells skipped more often and fainter; no CSS gradient), gone well before the text column. Below 1280px banner width, where the text runs close to the right edge: 35% width, about half opacity, no highlights (text over it stays at ≥4.5:1); below 640px cells are 16.5px. Deterministic (fixed seed, cells counted from the right edge, generated once and cached per column count); the component measures the banner with a `ResizeObserver` only to know how many columns fit. 100–430 rects per banner. Static.
  - **Favicon: 3×3 pixel mosaic** (added 2026-12-07). `public/favicon.svg`: nine 9px cells with 1px blue gaps on a `#2A4A9C` square, light top-left (`#D8E8F8`) to dark bottom-right (`#0B1F4B`) through `#8FAAD6`, `#4F72B8`, `#1F3A80`, echoing the banner mosaic's fade. `public/favicon.ico` (16 + 32 px) and `public/apple-touch-icon.png` (180 px, opaque) are generated from the SVG by `npm run icons` (`scripts/make-favicons.mjs`, dev dependency `@resvg/resvg-js`); rerun it and commit the outputs after changing the SVG. Linked in `index.html` as `/favicon.svg` etc., which Vite rewrites to `/living-book-rai-eo/…`; `theme-color` `#2A4A9C`.
  - **Footer (all pages):** navy band (`components/SiteFooter.jsx`). The site title as text. Page links and GitHub are on the right. Everything stacks on phone. The GitHub URL lives in `EXTERNAL_LINKS` in `config/navigation.js`.
- **Colors:** white page, very light gray (`subtle`) for alternate sections, near-black navy text, muted slate secondary text.
  - Blue accent `#2a4a9c` (hover `#1f3a80`, tint `#eaf1fb`), `navy` `#0b1f4b` for the footer, `accent-soft` `#d8e8f8` for the banner mosaic and light text on blue or navy, `line-strong` `#c5d1e3`. There are no gradients and no second accent.
  - Contrast: white on accent is about 8.2:1, `accent-soft` on accent about 6.6:1, and white on navy about 16:1.
- **Semantic colors**, used only where meaning requires it: `risk` (muted red) for Risk callouts and high-risk levels, `safe` (teal) for Responsible move callouts and good levels, `warn` (amber) for Draft banners and moderate levels. Callouts are a thin left border plus a light tint.
- **Shape:** sharp corners everywhere (Tailwind `borderRadius` is overridden to 0, with only a 2px `sm` available), 1px light-gray borders, and no heavy shadows. Interactive cards get an accent left edge on hover.
- **Typography:** Source Sans 3 for body and UI and Source Serif 4 for titles and headings, loaded from Google Fonts in `index.html`. They fall back to the system sans stack and to Georgia / `ui-serif`. Section labels are muted uppercase, and prose is capped at `max-w-prose`.
- **Navigation pattern:**
  - **Top nav:** text tabs with a 2px accent underline for the active page (`.tab`). The row uses `.scroll-row`: it fits without scrolling on desktop; on narrow screens it scrolls sideways with the scrollbar hidden, and never vertically. (The earlier vertical scrollbar came from a `-mb-px` on `.tab` inside an `overflow-x: auto` row.)
  - **No sub-tab row.** Lifecycle, Principles and Applications each open on a landing page (`pages/PartLanding.jsx`): intro from `content/parts.js`, then the chapters as cards with label and tagline (numbered for the Lifecycle).
  - **Chapter list** (`components/ChapterNav.jsx`) on landing and chapter pages: "Overview" (the landing page) first, then the chapters, in `readingOrder(page)`. The current item has the active-tab accent and weight (`.chapter-link`, `aria-current="page"`). Lifecycle stages are numbered 1–7 (`NUMBERED_PARTS`). From `md` up it is a sticky left column (15rem, 16rem from `lg`); labels wrap, no truncation. Below `md` it is a native `<details>` "Chapters · <current>" disclosure at the top of the content, holding the same list; it closes after navigating.
  - **Previous / Next** links at the end of every chapter, in the chapter list's order (the first chapter's Previous is the part overview).
- **Mobile:**
  - Viewport meta is `width=device-width, initial-scale=1`.
  - Buttons, tabs, chapter-list items, the Chapters disclosure, and footer links are at least 44px tall. Home entry cards are whole-card links.
  - Every multi-column grid collapses to one column below `md`.
  - Verified with no horizontal page scroll at 390 and 1280px after the restructure (320 and 768px before it).
- **Accessibility:** a visible `:focus-visible` outline (accent, or white on the blue and navy bands), AA-contrast tokens, `aria-current` on the active tab and chapter-list item, a skip link. On Home the hero holds the page `h1`; on other pages the header title is the `h1`.
- **Where tokens live:** CSS variables in `:root` in `src/index.css` (change the accent there), mapped to Tailwind color names in `tailwind.config.js`. Shared component classes (`card`, `card-interactive`, `section-label`, `link`, `btn-primary`, `btn-secondary`, `option-btn`, `tab`, `chapter-link`, `scroll-row`, `skip-link`, `callout-*`) are in `@layer components` in `index.css`.

---

## Current Implementation Status

## Completed Tasks (Done)

1. **Project bootstrap and core stack setup**
   - Vite + React app, Tailwind/PostCSS, Lucide React, `gh-pages` deploy flow

2. **GitHub Pages deployment pipeline**
   - `predeploy` + `deploy` scripts; README documents deploy and `curl -I -L` verification

3. **Restructure into two complementary views**
   - Home page, Applications page, Lifecycle Questions page, Simulator
   - Hash routing, navigation config, shared case store and schema
   - `App.jsx` decomposed into config / content / components / pages / labs
   - Fairness question page built (framing, why it matters, failure modes, best practices, checklist, cases, related questions)
   - Agriculture application page built (intro, domain failure points, go-deeper links, two cases, related questions)
   - All remaining sub-pages render as drafts with `DraftBanner` and the existing case content
   - `package.json` `homepage` fixed to `https://ai4rs.github.io/living-book-rai-eo`

4. **Removed the Fairness Lab and the agriculture running example**
   - The interactive "Fairness Lab: Crop Insurance Transfer Across Regions" and the EU-trained crop mapping running example were not meaningful to readers.
   - Deleted `FairnessTrainingLab`, its presets and region data, and the fairness raster CSS. Git history keeps them recoverable.
   - No replacement interactive content has been added yet.

5. **Visual redesign** (see Visual design system)
   - Light theme, blue accent, sharp corners, serif headings, centralized tokens
   - Simulator restyled with logic unchanged

6. **Branding and mobile polish** (later stripped of GRSS / IADF identification, see Branding)
   - Logo lockup in the header, Home hero band, navy footer with logos and a group credit (both since removed)
   - Blue accent, navy and accent-soft tokens, Source Serif 4 / Source Sans 3
   - 44px tap targets, one-column grids on phone, overflow checked from 320px up

7. **Forests / Climate split and the first evidence-backed case** (branch `forests-green-ai`)
   - "Forests & climate" split into separate Forests and Climate drafts; existing cases moved accordingly
   - New question draft **Green AI & energy** (`green-ai`): framing, guiding questions (incl. training with less energy by fine-tuning pretrained / foundation models), key decisions
   - New Forests case **Pretrained model for 3D tree mapping**, tagged Green AI, GenAI, and Training data, with real numbers from Rizaldy et al. (2026), *Remote Sensing of Environment* 345, 115564 (doi:10.1016/j.rse.2026.115564), checked against arXiv 2511.06331v3: training time 44.51 → 35.56 min, energy 0.5813 → 0.4605 kWh, estimated emissions 0.2215 → 0.1754 kg CO₂ (about −21%); mAP with 1% of labels 45.56 (scratch) vs 76.77 (pretrained), versus 76.72 with all labels
   - Notes shown on the card: the energy comparison is at equal accuracy (the fine-tuned run stops once it reaches the from-scratch model's best accuracy; clarified by the first author, the paper says "similar accuracy"); the mAP row comes from the same SCION experiments; pretraining energy is not reported or counted, framed from the end-user view (pretraining runs once, fine-tuning repeats per site and task)

8. **Forests and Green AI & energy built as second tabs**
   - Forests: intro, four forest-specific failure points, go-deeper links to Green AI and Training data, and the tree-mapping case on its own
   - Green AI & energy: why it matters, five failure modes, best practices (fine-tune a pretrained or foundation model; stop at the target accuracy; measure and report energy at equal accuracy; share weights), checklist
   - The deforestation enforcement case left Forests (`application: null`); it still appears on the Transparency & accountability question page
   - Built pages are now two content-driven templates (`ApplicationChapter`, `QuestionChapter`); setting `status: "built"` in `config/navigation.js` switches a page to the full layout
   - A case that is alone in its band spans the full width, with its evidence in a second column on large screens

9. **Restructure into Lifecycle, Principles and Applications (outline only)**
   - Top nav: Home · Lifecycle · Principles · Applications · Simulator. Principles replaces Lifecycle Questions.
   - Pages, sub-tabs, taglines and each part's section outline in `config/navigation.js`; one template (`pages/ChapterPage.jsx`) renders every chapter with a draft banner and a placeholder per section.
   - Home rewritten as three placeholder sections with entry cards; hero has three buttons; header description updated.
   - Removed the old content and the code that only served it: `content/cases.js`, `questions.js`, `applications.js`, `mapScenes.js`, the question and application chapter and draft pages, `CaseCard`, `CaseEvidence`, `CrossLink`, `RelatedQuestions`, `DummyMapPanel`, `BulletList`, `SHOW_PLACEHOLDER_MAPS` and the map animation CSS. All of it, including the evidence-backed tree-mapping case (Rizaldy et al., 2026, doi:10.1016/j.rse.2026.115564), is in git history; last present at `abe84e6`.
   - Old `#/questions/<id>` and `#/applications/forests-climate` links redirected at the time (redirects removed in item 19).

10. **Repo moved to the ai4rs organization** (2026-10-26)
   - The repository moved from the personal `aldinorizaldy` account to the `ai4rs` organization; the repo name is unchanged.
   - New URLs: repo https://github.com/ai4rs/living-book-rai-eo, site https://ai4rs.github.io/living-book-rai-eo/.
   - Updated `package.json` `homepage`, the footer GitHub link (`EXTERNAL_LINKS` in `config/navigation.js`), and README. `vite.config.js` `base: "/living-book-rai-eo/"` is unchanged because the repo name is the same.

11. **"Who we are" section on Home** (after "How to read the book")
   - Data in `src/content/team.js` (`WHO_WE_ARE`: title, intro, contribute line, `people: [{ name, role, affiliation, link? }]`, where `link` is `{ label, href }`, and without `href` the label shows as plain text). Rendered by `components/TeamList.jsx`; the contribute line links to `EXTERNAL_LINKS.github`.
   - The three people are **placeholders** (`[Name]`, `[Role in the book]`, `[Affiliation]`, `[Link]`) to be replaced. `content/contributors.js` (chapter credits) is separate and not pulled in.
   - The section names no working group, organization, or initiative.
   - Built to move later: a separate "Who we are" tab only needs a page in `config/navigation.js` and a route that renders `WHO_WE_ARE` with `TeamList`, then the Home section can be removed or shortened to a link.

12. **Lifecycle adapted to EO, with its source cited**
   - Seven stages keep the NIST AI RMF spine and ids; labels and one-line taglines are EO-specific, and `nist` keeps the NIST name (see Content schema).
   - "Where this lifecycle comes from" note with NIST and OECD references on the first stage page (since moved into the Lifecycle landing page, see 14).
   - `ChapterHeader` gained an optional `note` line under the title.

13. **Deploys moved to GitHub Actions** (2026-11-06)
   - `.github/workflows/deploy.yml` builds and publishes on every push to `main`; Pages source switched to GitHub Actions. First manual run succeeded and the live site matched the local build.

14. **Landing pages and a chapter sidebar instead of sub-tabs**
   - `#/lifecycle`, `#/principles`, `#/applications` open a landing page per part (`PartLanding.jsx`, intro in `content/parts.js`); unknown chapter ids and `#/questions` open the landing page.
   - Sub-tab row removed; left chapter list (`ChapterNav.jsx`) with Overview + chapters, numbered for the Lifecycle, sticky on desktop and a "Chapters" disclosure on phone. Previous / Next at the end of each chapter.
   - Lifecycle source note moved from a box on the first stage into the Lifecycle landing intro, at the normal reading width.
   - Top nav scrollbar fixed and hidden when the row scrolls; skip link added.
   - Removed `SubTabs.jsx`, `SourceNote.jsx`, `content/lifecycle.js`; renamed `*_TABS` → `*_CHAPTERS`, `SUB_TABS` → `CHAPTERS`, `SUB_TAB_ALIASES` → `CHAPTER_ALIASES`.

15. **Revised principle list** (2026-11-06)
   - Eight principles, in order: Transparency, Fairness, Privacy, Robustness & security, Uncertainty & reliability, Energy efficiency (Green AI), Human oversight & agency, Social impact, each with a one-line tagline in `PRINCIPLE_CHAPTERS`. No source note.
   - Removed `explainability-transparency`, `uncertainty-robustness`, `accountability`, `sustainability`, `reproducibility-documentation`, `stakeholder-engagement`; old ids and question ids redirected at the time (redirects removed in item 19).
   - Chapter template and placeholders unchanged; nothing else referenced principles by id.

16. **Dummy simulator removed** (2026-11-06)
   - The dummy Integrated Simulator (made-up numbers) was removed; last commit with it: `7564000`. Superseded by item 22.

17. **Chapters as Markdown files, and contributor docs** (2026-11-07)
   - 21 chapter files in `src/content/chapters/<part>/<id>.md` with front matter (`status`, `contributors`) and the part's `##` outline, all "To be written." for now. Rendered by `ChapterPage` with `marked` and the `.chapter-prose` styles (see Content schema → Chapter files).
   - "Edit this chapter on GitHub" link on every chapter, so people without push access can fork, edit and open a pull request in the browser.
   - `content/contributors.js` and the `contributor` chapter field removed (nothing used them); credits now live in each file's front matter.
   - `scripts/check-chapters.mjs` (`npm run check:chapters`, also runs before `npm run build`) and the pull request workflow `.github/workflows/check.yml` (no deploy).
   - `CONTRIBUTING.md` (chapter table, what goes in each section, Markdown cheat sheet, figures, references, credits, browser and local workflows, review), `.github/pull_request_template.md`, `.github/ISSUE_TEMPLATE/chapter.md`. The README now leads with contributing; Home's contribute line links to `CONTRIBUTING.md`.
   - Verified with temporary test content in Principles › Fairness (paragraphs, `###`, lists, chapter links, a table, a figure under the base path, references, a contributor, `status: ready`) at 390px and 1280px via `npm run build && npm run preview`, then reverted.

18. **Accountability added as a principle** (2026-11-26)
   - Ninth principle, between Human oversight & agency and Social impact: id `accountability`, tagline "Who answers for each decision and output is clear, records allow it to be audited, and those affected can seek redress."
   - The `accountability` → `human-oversight-agency` alias from item 15 was removed, so `#/principles/accountability` opens the new chapter. New file `src/content/chapters/principles/accountability.md` (placeholder outline).


19. **Redirects for old links removed** (2026-11-26)
   - `PAGE_ALIASES` and `CHAPTER_ALIASES` deleted from `config/navigation.js`, and `parseHash` simplified to match. No one had bookmarked or linked the retired addresses.

20. **Forgiving contributor front matter** (2026-11-28)
   - Test edits from the GitHub web editor (commits `fce5af4`, `5bd71e5`) wrote `contributors: Name (Affiliation)` on one line, which the strict parser rejected, failing the deploy until `863ca77` fixed the format. The deploy check worked as intended (the live site stayed on the last good build).
   - `parseChapterFile` now accepts any indentation, skips empty slots, reads the one-line form, and lower-cases `status` (see Content schema → Chapter files). A contributor with no name is skipped instead of being an error.
   - All chapter files except Forests (already credited) replaced `contributors: []` with an empty `- name:` / `role:` slot. `CONTRIBUTING.md` "Credit yourself" updated.

21. **"Energy efficiency (Green AI)" renamed back to "Sustainability (Green AI)"** (2026-11-28)
   - Label, id (`energy-efficiency` → `sustainability`, so `#/principles/sustainability`) and chapter file (`principles/sustainability.md`) changed. Tagline unchanged. No redirect from the old id (see item 19).

22. **Simulator route replaced by the Sen1Floods11 flood-map audit** (2026-12-07)
   - Replaces the "coming soon" placeholder (`pages/SimulatorPage.jsx`, deleted; last present at `fede789`). The planned Flood Hub example was never applied to this repo, so there was nothing of it to remove.
   - Nav: id and label stay `simulator` / "Simulator" (briefly labelled differently in `b8b9773`, reverted the same day at the user's request); new tagline. Don't rename the page.
   - Intro names the dataset (Sen1Floods11, Sentinel-1 radar, 11 flood events, hand-drawn water), the task (segmentation: water or not water per pixel) and the two methods (U-Net vs. Otsu thresholding). The Sources line calls the numbers "our own experiment" (no manuscript mention on the page).
   - Page (`labs/FloodAuditTab.jsx`): world map (equirectangular, 75°N–60°S, one circle per region sized by √test images, Bolivia dashed as not in training) that recolours per step; step tabs + Back / Next; 1 Overall score (0.66 vs 0.55), 2 Fairness (method toggle, pass-mark slider 60–100%, dot plot with 95% ranges, live fail counter), 3 Uncertainty & reliability (pooled / per-region, wrong / missed water, bar chart against the 90% promise and 85% pass), 4 Your decision (per-region choice, presets, live average and "problems without a warning"); Data and sources. Map circles and chart rows select each other.
   - **Numbers** live only in `labs/floodAuditData.js` and come from our experiment report (Section 7 of the manuscript in review): IoU means over 5 runs, 95% bootstrap ranges over images per region. Don't change or re-round them. `npm run check:flood-audit` asserts the expected results (fails per step, averages 0.63 / 0.58 / 0.64, unwarned problems 5 / 3 / 0).
   - **Map coordinates are computed**, not approximate: the mean centre of each region's hand-labelled images, from the bounding boxes of all 446 items in the public Sen1Floods11 v1.1 STAC catalog. Fallback coordinates are kept in the data file but unused.
   - Land outline: `scripts/build-world-path.mjs` (Natural Earth 1:110m land, public domain; clipped, projected, simplified; ~25 KB). No new dependencies; the page loads nothing from the network.
   - `option-btn` class restored to `index.css` (same style as before item 16). Pass / fail colours `#009E73` / `#b42318` are page-specific constants in the data file, not design tokens.
   - **Per-image map (Part B, 2026-12-07):** a Regions | Images toggle on the map. In Images mode each of the 103 images is a dot at its own centre, pushed apart so none overlap, coloured on a one-hue blue ramp (light = score 0, dark = 1; `COLORS.sequential`) with a legend; images with no score are hollow. The region circle becomes an outline in the step's colour that encloses its dots. Step 2 dots follow the method toggle; other steps show the AI model's score. Hover or tap a dot for its id and both scores.
   - Verified at 390 and 1280px (`npm run build && npm run preview`, headless Chrome): no horizontal scroll, every control updates map / chart / counter / callouts / results panel, keyboard step navigation, no console errors.

---

## In Progress

1. **Production parity verification between local and GitHub Pages**
   - Under the old `gh-pages` branch flow the live URL intermittently served older hashed assets. Since 2026-11-06 deploys go through GitHub Actions; keep checking parity for a few deploys to see whether that is resolved.
   - After each deploy, check the workflow run is green in the Actions tab and compare the asset hashes in the live `index.html` with a local `npm run build`.

---

## Blocked

No hard engineering blockers.

---

## Upcoming Tasks (Next)

1. **Write the chapters** in their Markdown files (`src/content/chapters/`), following `CONTRIBUTING.md`: Principles first, then Lifecycle and Applications; Home's first two sections separately (still in `pages/Home.jsx`). The removed Forests / Green AI material and the tree-mapping case (at `abe84e6`) are a natural starting point for Sustainability and Forests.

2. **References**: each principle and application chapter has a References section to fill.

3. **Paper track**: separate, narrower storyline (see Early Ideas alignment)

4. **Stabilize GitHub Pages serving** (see In Progress)

---

## Key Architectural Decisions

1. **Home + Lifecycle + Principles + Applications**
   - Principles hold the general guidance, each stated once. Each question in a principle chapter names the lifecycle stage where it arises.
   - Lifecycle chapters point to the principle questions for their stage instead of repeating them.
   - Applications walk one domain through the lifecycle stages and name the principles most at stake there.

2. **One outline per part, one chapter template, one Markdown file per chapter**
   - Each part's section headings are defined once in `config/navigation.js` and rendered by `pages/ChapterPage.jsx`, so every chapter of a part has the same shape.
   - Chapter text is plain Markdown so domain experts can write it without React, in the GitHub web editor or locally. Structure (titles, taglines, NIST notes, outline) stays in `navigation.js` with the maintainers; `scripts/check-chapters.mjs` keeps the two in line.

3. **Hash routing without react-router**
   - `#/page/sub` routes are linkable and work on GitHub Pages without 404 fallbacks or new dependencies. This replaces the earlier decision to use a single-page, tab-driven UI without routes: the site is still a single-page app, but every page now has a shareable URL.

4. **Page names are working titles kept in one config file**
   - `src/config/navigation.js` holds main page names and taglines, chapter ids and labels, and chapter section outlines. Renaming happens there.

5. **Centralized design tokens**
   - Colors live as CSS variables in `src/index.css` and are consumed through Tailwind token names. Components use tokens and shared classes, not hard-coded hex values. Changing the accent takes one edit.

6. **No interactive content unless it is meaningful to readers**
   - The Fairness Lab was removed rather than kept as filler. Chapters get an interactive element only when one is genuinely useful to readers.

7. **No made-up numbers on the site**
   - The dummy Integrated Simulator was removed rather than kept as an illustration. The Simulator now runs on our own Sen1Floods11 experiment results; any interactive page must do the same (real model or published results).

8. **Lightweight SVG/CSS visualizations instead of map SDKs**

9. **Deploy with GitHub Actions on push to `main`**
   - Replaced the `gh-pages` branch flow (`npm run deploy`) on 2026-11-06, so pushing and going live are one step. The `gh-pages` branch, the `deploy` / `predeploy` scripts and the `gh-pages` package were removed the same day.

---

## Technical Debt and Known Issues

1. **Every chapter is a placeholder**
   - All 22 chapter files contain only their section outline, so every chapter page shows placeholders and a draft banner. Home's first two sections are placeholders too.

2. **No references yet**

3. **No automated tests**
   - Changes are validated by `npm run build` (which runs the chapter check first), `npm run check:flood-audit` for the Simulator's logic, a server-side render of every route, and manual visual checks.

4. **GitHub Pages live/stale mismatch** (see In Progress)

### Open questions

- **Simulator:** once the manuscript is published, decide whether the Sources line should cite it (it now says "our own experiment").

---

## Early Ideas alignment

The original brief (Early Ideas) proposed two ways to organize the book:

- **Application-driven**: start from an EO application domain (agriculture, hazards, urban, forests, security) and show which responsibility issues arise there. → **Applications** page.
- **Question-driven**: start from questions a practitioner faces across the AI lifecycle. → split into **Principles** (the questions, grouped by principle) and **Lifecycle** (the stages where they arise).

Decision 1 describes how the three parts refer to each other instead of repeating content.

The **paper** needs a separate, narrower storyline than the Living Book, for example one question traced through one or two applications. It has not been started.

---

## Handoff Notes for Next AI Agent

1. **The book is an outline.** Every chapter renders from `pages/ChapterPage.jsx`, with its text from `src/content/chapters/<part>/<id>.md`. The part's section list is `CHAPTER_SECTIONS` in `config/navigation.js`; to rename a section heading, change it there and in every chapter file of that part (`npm run check:chapters` lists any file left behind).

2. **To write a chapter:** edit its Markdown file (see `CONTRIBUTING.md` and Content schema → Chapter files). Keep the shared outline and the division of labor in decision 1. Credit authors under `contributors:` in the file's front matter; set `status: ready` when done. Don't move chapter text into `.js` files.

3. **Recover old material from git** where useful: `git show abe84e6:src/content/cases.js` (including the tree-mapping case with its evidence table), `questions.js`, `applications.js`, and `src/components/CaseEvidence.jsx`.

4. **Use the design tokens and shared classes** (`card`, `section-label`, `callout-*`, `btn-*`, `tab`) for new UI. Do not hard-code colors or add rounded corners.

5. **Start a paper track** with its own, narrower storyline.

6. **Pushing to `main` deploys the site.** Push only when the user asks, since a push is also a release. After the workflow run finishes, confirm live parity: compare the asset hashes in the live `index.html` with a local `npm run build`.
