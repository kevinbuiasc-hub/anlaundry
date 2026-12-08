# Technical SEO and Performance Audit — An Laundry
**Audit date:** 2026-12-08  
**Repository:** kevinbuiasc-hub/anlaundry  
**Audit branch:** seo/technical-audit-2026-12-08  
**Scope:** Source review of homepage, blog index, 10 published articles, legacy redirects, robots.txt, sitemap.xml; production asset build; Lighthouse CI on homepage and blog index.

## Executive summary

The repository has a solid technical SEO baseline. The performance changes are prepared on this branch and have passed the automated build plus Lighthouse CI workflow.

Completed on this branch:
- Removed Tailwind Play CDN from 13 public HTML/template files and replaced it with a compiled, minified static stylesheet.
- Generated 15 WebP assets for the live site's referenced raster images, including a dedicated 960 × 960 homepage LCP image.
- Added intrinsic width and height to 66 image elements where source metadata was available.
- Added lazy loading and asynchronous decoding to below-the-fold images; prioritized the first content image.
- Added Google Fonts preconnects and preload for the locally hosted Poppins regular font.
- Added Lighthouse CI for mobile and desktop, plus automated Core Web Vitals diagnostics.

The production `main` branch has not been changed. The changes are in Pull Request #5 and are not live until merged and deployed.

## Baseline SEO checks

| Area | Result | Evidence |
|---|---|---|
| Language and mobile | Pass | HTML pages declare `lang="vi"` and viewport metadata |
| Homepage metadata | Pass | Title, description, self-referencing HTTPS canonical, Open Graph and Twitter metadata |
| Headings | Pass | One H1 on homepage and each published article checked |
| Published article metadata | Pass | Title, description, canonical, index/follow and one H1 on all 10 published articles |
| Structured data syntax | Pass | JSON-LD parsed successfully on checked pages |
| Robots policy | Pass in source | `Allow: /`, `Disallow: /canva-preview/`, sitemap declaration |
| Sitemap structure | Pass in source | Homepage, blog index and 10 published articles; noindex legacy category excluded |
| Content image alt | Pass | Checked content images have alternative text; hidden Meta tracking pixel is intentionally decorative |

## Fixes implemented on this branch

### 1. Tailwind CDN replaced with static CSS

- Removed `https://cdn.tailwindcss.com` from the 13 public HTML/template files.
- Added `assets/css/tailwind.min.css`, generated with Tailwind CSS 3.4.17.
- Compiled CSS size: 31,111 bytes (about 30.4 KiB).
- Added `tailwind.config.cjs`, package scripts and pinned build dependencies.
- Added a GitHub Actions workflow that builds CSS and commits generated assets to the PR branch.

The excluded `/canva-preview/` development preview remains outside this production change and is disallowed by robots.txt.

### 2. Image optimization

- Generated 15 WebP assets for referenced site images; original source files are retained for rollback.
- Added width and height to 66 image elements using actual image metadata.
- Below-the-fold images use lazy loading and asynchronous decoding.
- The first content image is eager and uses high fetch priority.
- Added a dedicated homepage hero variant at 960 × 960, with an image preload hint.

Homepage hero image size:
- Original JPEG: 501,475 bytes
- Dedicated LCP WebP: 105,554 bytes
- Reduction: approximately 79%

### 3. Font loading

- Added preconnect hints for Google Fonts origins where Google Fonts is used.
- Preloaded the local Poppins regular WOFF2 font used by headings.
- Kept `font-display: swap` in the shared typography stylesheet.

### 4. Legacy canonical

Removed the fragment canonical from `gioi-thieu/index.html`. The page remains `noindex, follow` and retains its redirect to `/#about`.

## Lighthouse CI results

Automated lab tests ran on the built static site in GitHub Actions. One run per URL and device profile was used; Lighthouse results can vary between runs.

| Page | Device | Performance | FCP | LCP | CLS | TBT |
|---|---|---:|---:|---:|---:|---:|
| Homepage | Mobile | 79 | 2.5 s | 4.1 s | 0.019 | 223 ms |
| Blog index | Mobile | 93 | 2.2 s | 2.9 s | 0.017 | 22 ms |
| Homepage | Desktop | 98 | 0.8 s | 1.1 s | 0.001 | 36 ms |
| Blog index | Desktop | 98 | 0.8 s | 1.0 s | 0.000 | 2 ms |

Interpretation:
- Desktop performance is strong in this lab run.
- Mobile blog index is substantially improved and close to the LCP target.
- Mobile homepage still needs work: LCP is above the 2.5 s target and TBT is slightly above the 200 ms good threshold.
- CLS is within the good range in the tested runs.

### Remaining mobile homepage issue: third-party tracking JavaScript

Lighthouse diagnostics identify the following third-party scripts on the homepage:
- Google Tag Manager
- Meta Pixel (`connect.facebook.net`)
- TikTok Pixel (`analytics.tiktok.com`)

The report flags substantial unused JavaScript for these third-party resources, and long tasks include Meta, TikTok and GTM scripts. Deferring their initialization until after the page load/idle period is a likely next optimization, but it changes when PageView and remarketing events are sent. This has deliberately not been changed without approval.

## Not changed / verification still required

- `robots.txt` and `sitemap.xml`: source-level checks passed, but confirm live HTTP 200 responses after deployment.
- Sitemap `lastmod`: one article entry has no lastmod; optional, and should only be added with a verified modification date.
- Structured data: homepage already includes Organization and two DryCleaningOrLaundry entities. Enrich only with verified branch details.
- Core Web Vitals field data: Lighthouse CI is a lab test. Real-user LCP, INP and CLS must be checked in Search Console / CrUX after deployment.
- Live HTTP status, redirect chains, Googlebot access and full-site broken-link crawl still require production verification.

## Post-merge checklist

1. Confirm `/assets/css/tailwind.min.css` and all referenced WebP images return HTTP 200.
2. Confirm `/robots.txt` and `/sitemap.xml` return HTTP 200.
3. Inspect the homepage and a representative article on mobile and desktop.
4. Re-run PageSpeed Insights against the live domain.
5. Review Search Console Page Indexing and Core Web Vitals after enough field data is available.

**Audit limitation:** This report combines source-level review and Lighthouse lab tests on the PR build. It does not claim production deployment, Google indexation, CrUX field performance or rankings.
