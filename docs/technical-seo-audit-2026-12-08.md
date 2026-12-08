# Technical SEO audit — An Laundry
**Audit date:** 2026-12-08  
**Repository:** kevinbuiasc-hub/anlaundry  
**Branch audited:** main  
**Scope:** Source-level review of homepage, blog listing, 10 published article pages, legacy redirect pages, robots.txt and sitemap.xml.

## Executive summary
The repository has a sound SEO baseline: Vietnamese language declaration, mobile viewport, homepage title/description/canonical, crawlable robots rules, an XML sitemap, one H1 on the homepage and each published article, and syntactically valid JSON-LD on the pages checked.

One concrete canonical issue was corrected on the audit branch: the legacy /gioi-thieu/ redirect had a canonical URL containing a fragment (/#about). The canonical tag was removed because the page is intentionally noindex, follow and redirects users to a section of the homepage; a canonical tag is unnecessary on this redirect document.

No broad or risky changes were made to the live production branch.

## Checks passed
| Area | Result | Evidence |
|---|---|---|
| Language and mobile | Pass | HTML pages declare lang=vi and viewport metadata |
| Homepage metadata | Pass | Title, description, self-referencing HTTPS canonical, Open Graph and Twitter metadata |
| Homepage headings | Pass | Exactly one H1 |
| Published article metadata | Pass | Each of the 10 published posts checked has a title, meta description, canonical, index, follow, and exactly one H1 |
| Structured data syntax | Pass | JSON-LD parsed successfully on all checked pages that contain it |
| Robots policy | Pass in source | Allow: /, Disallow: /canva-preview/, and sitemap declaration are present |
| Sitemap structure | Pass in source | XML urlset contains homepage, blog index and 10 published posts; noindex legacy category route is excluded |
| Image alternative text | Pass for content images checked | The only image without alt on the homepage is the hidden Meta tracking pixel |

## Fixed on this branch
### Legacy /gioi-thieu/ canonical
- Before: noindex, follow page redirected to /#about but declared https://www.anlaundry.com/#about as canonical.
- Change: removed the canonical tag. The page remains a noindex redirect and its redirect behavior is unchanged.
- File: gioi-thieu/index.html

## Findings and recommended follow-up
### Medium — Tailwind Play CDN is loaded in production
The homepage and blog article template load https://cdn.tailwindcss.com. Tailwind's browser/CDN build is convenient for prototyping but adds runtime work and is not the preferred production delivery method.
**Recommendation:** build and serve a static, minified CSS file from the repository. Before changing it, inventory all Tailwind classes used across every HTML page and verify responsive states, interactive components and article layouts. This is a performance improvement recommendation, not a measured Core Web Vitals failure.

### Medium — Explicit image dimensions are mostly absent
Most content images do not declare both width and height. Browsers may not reserve the correct aspect ratio before image download, which can contribute to layout shift.
**Recommendation:** add intrinsic dimensions (or a reliable aspect-ratio) to content images using the real source dimensions. Do not guess dimensions. Keep the primary/LCP image eager or high-priority and lazy-load below-the-fold images.

### Medium — Core Web Vitals and live HTTP behavior still need field/lab verification
A source review cannot establish actual LCP, INP, CLS, mobile performance, server response codes, redirect chains, or Googlebot's live access. The web inspection in this audit could read the homepage but could not retrieve /robots.txt and /sitemap.xml directly.
**Recommendation:** run PageSpeed Insights for mobile and desktop, review Search Console Page Indexing and Core Web Vitals, and confirm that the live robots and sitemap URLs return HTTP 200 with the expected content.

### Low — Sitemap lastmod consistency
One listed article URL currently has no lastmod value. This is optional in the sitemap protocol and is not an indexing blocker. Add it only when the actual last significant modification date is known; do not fabricate dates.

### Low — Structured data enrichment opportunity
The homepage already has Organization and two DryCleaningOrLaundry entities. Consider adding stable absolute @id values, business URLs and verified branch details consistently. Only add details such as geo coordinates, postal codes, social profiles or opening-hour exceptions after they are verified against the real business information.

## Not changed
- robots.txt: no source-level blocking issue found.
- sitemap.xml: no malformed XML or noindex URL inclusion found in the source reviewed.
- Published article canonicals and index directives: no obvious mismatch found.
- Legacy /blog/kien-thuc-giat-say/ route: it is marked noindex, follow, points to the blog index and is not included in the sitemap; retained as a legacy route.

## Verification required after deployment
1. Confirm https://www.anlaundry.com/robots.txt and https://www.anlaundry.com/sitemap.xml return HTTP 200.
2. Inspect /gioi-thieu/ to confirm it still redirects to /#about and remains noindex.
3. Run PageSpeed Insights (mobile and desktop) and compare LCP, INP and CLS.
4. In Google Search Console, inspect the homepage and a representative article, then review Page Indexing and Core Web Vitals reports.

**Audit limitation:** This is a repository/source-level audit plus a public homepage inspection, not a complete authenticated crawl or a Search Console/CrUX report. No ranking, indexation or performance score is claimed.