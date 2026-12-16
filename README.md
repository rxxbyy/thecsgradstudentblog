# The CS Grad Student

A bilingual, static Astro blog about a computer science master's at CICESE. Tailwind handles layout, with Source Serif 4 and DM Sans served locally.

## Local development

Use the Node version in `.node-version`. Run `npm ci` and `npm run dev`. The default preview shows published posts only. Use `EXAMPLES=1 npm run dev` to include the bilingual test fixture with math, code and footnotes. Run `npm run build` followed by `npm run preview` to see the publication build.

## Publishing an essay

1. Work privately in the ignored `drafts/` directory. Everything committed to this repository, including examples and previous revisions, is public.
2. Copy the structure of `src/posts/welcome.md`. Give each essay a stable `pair` ID and a lowercase `path` per edition. Use hyphens in place of spaces. Both editions share a pair and tag IDs. Choose `en` or `es`, a title, an optional short summary, at least one tag and a YYYY-MM-DD publication date. The date sorts posts and does not schedule them.
3. Optional fields include `updated` and `minutes` (override the approximate 220 prose words/minute). Use second-level headings for sections. Three or more generate an outline. Use fenced code with language names, dollar signs for math, descriptive alt text and relative Markdown images alongside the post. Astro processes local images at build time.
4. Move reviewed files into `src/posts/` and set `status: published`. Only published articles go into production. An absent translation falls back to the original in the other posts index. Topic IDs are shared. The Markdown body, including references and internal links, belongs to each edition.
5. Run the checks below. A push to main publishes via GitHub Actions. Revert a faulty commit and push to roll back.

## Idea map

The home page starts with a pannable isometric map. The list stays available without scripts. Each article gets a node automatically. Posts sharing a tag link in date order. To attach an idea to a passage, add an optional `ideas` mapping in that edition's frontmatter. Numbers count top-level prose paragraphs starting at one.

```yaml
ideas:
  Computer science: 1
  Writing in English: 2
```

Reuse an idea label across posts to show the related excerpts together. Keep the paragraph numbers and labels current when editing or translating. The preview uses the actual paragraph text. Check each language separately.

## Optional local translation

Run `npm run translate -- src/posts/welcome.md` or point to a private Markdown file. Transformers.js downloads the corresponding Xenova OPUS-MT model from Hugging Face and runs inference locally. No API key is required. The first run needs network access and disk space for the model. Drafts and cached segments stay untracked. Put identifiers in backticks. The translator skips code and equations, verifies Markdown structure, and rejects embedded HTML or long segments. It writes a new draft keyed by the source hash and reuses unchanged translations from the local cache.

Check technical terms, names, negation, formulas, image descriptions, heading anchors, links and the localized slug by hand. In testing, the model confused graph edges with borders. Never publish raw output. Preserve the generated sourceHash for stale translation warnings. Compare later drafts with the edited edition and merge changes manually. The site works without running the translator.

## Checks

Run `npm run check`, then `npx playwright install chromium --only-shell`, `EXAMPLES=1 npm run build` and `npm test`. The browser tests require Python 3 for a temporary static server. Run `npm run build` again before serving production. Builds check internal links, anchors and the compressed script budget. Also check focus order, zoom, print layout, VoiceOver, forced colors and real mobile devices before major reader changes.

## Hosting

The default build targets https://rxxbyy.github.io/thecsgradstudentblog/. GitHub may redirect this to the account’s own Pages domain. For the custom domain, verify the domain in the GitHub account and retain the verification TXT record. Set the Pages custom domain to thecsgradstudent.blog. Set repository Actions variables SITE_URL to https://thecsgradstudent.blog and BASE_PATH to / and rerun the workflow. In Cloudflare configure the apex and www as DNS-only records targeting rxxbyy.github.io using apex CNAME flattening. Preserve unrelated records. Follow [GitHub’s domain guide](https://docs.github.com/en/pages/configuring-a-custom-domain-for-your-github-pages-site/managing-a-custom-domain-for-your-github-pages-site) and enforce HTTPS once the certificate is ready. Check both languages, feeds, assets and deep links after switching.
