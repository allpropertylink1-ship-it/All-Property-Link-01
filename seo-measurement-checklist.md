# SEO Measurement Checklist — www.allpropertylink.com

Verify after each main-site deploy (and ~weekly afterward). Anything unchecked → investigate.

**Canonical host is `www.allpropertylink.com`** — the apex (`allpropertylink.com`) 308-redirects to www (Vercel domain config). All robots/sitemap/canonicals/JSON-LD emit `https://www.allpropertylink.com` via `siteUrl()` (`lib/seo.ts`); override with `SITE_URL` env if the redirect is ever flipped.

## After deploy (once)

| Check | How | Expected | Status |
|---|---|---|---|
| robots.txt serves | `curl https://www.allpropertylink.com/robots.txt` | sitemap URL = `https://www.allpropertylink.com/sitemap.xml` (no `*-vercel.preview` / VERCEL_URL hosts) | ☐ |
| sitemap serves | `curl https://www.allpropertylink.com/sitemap.xml` | 200; ~440 URLs; all `https://www.allpropertylink.com/...`; cities slugified & deduped; no "test" titles | ☐ |
| Apex redirects | `curl -I https://allpropertylink.com` | 308 → www | ☐ |
| Homepage JSON-LD | view-source `https://www.allpropertylink.com` | `Organization` + `WebSite` + `SearchAction` blocks with www URLs | ☐ |
| Listing canonical + JSON-LD | view-source one live listing (from sitemap) | `<link rel="canonical">` = current URL; `RealEstateListing` + `BreadcrumbList` JSON-LD; title = `<title> | All Property Link` exactly once | ☐ |
| City page | `/properties/kisumu` | 200; `<title>` = `Properties in Kisumu | All Property Link`; canonical correct | ☐ |
| Service detail | `/services/<id>` from sitemap | title = `service title | All Property Link` (no doubled brand); `Service` JSON-LD with www URL | ☐ |
| Legacy URL handling | hit `/properties/Kisumu/<slug>` (wrong case) or `/properties/nairobi/<slug>` (wrong city) | 200 + `<meta id="__next-page-redirect" http-equiv="refresh" content="1;url=/properties/kisumu/...">` + canonical to the canonical URL (soft redirect — Google consolidates via canonical+refresh) | ☐ |
| Agent pages | `/agents/<id>` from sitemap | 200; title = `Name — APL Representative | All Property Link`; canonical www; `RealEstateAgent` + `BreadcrumbList` JSON-LD; 50-card listings grid (client `AgentListingsGrid` — PropertyCard has `onError` so it cannot be rendered in a server page); unknown id → not-found UI (HTTP 200 + `noindex`, streaming shell — matches listing-page behavior) | ☐ |
| Agent directory | `/agents` | 200; title = `APL Representatives | All Property Link`; cards link to `/agents/<id>` with Call + WhatsApp + View profile | ☐ |
| Sitemap agent URLs | `curl https://www.allpropertylink.com/sitemap.xml` | contains 11 `/agents/<id>` entries (priority 0.4, monthly), all www | ☐ |

## Weekly (Google Search Console)

| Metric | Target | Trend |
|---|---|---|
| Indexed pages | grows week-over-week | |
| Sitemap errors | 0 | |
| Core Web Vitals (LCP) | < 2.5s on listing pages | |
| 404s on indexed URLs | 0 (check "Page indexing" report) | |

## Monthly

- Search for `site:allpropertylink.com` — count indexed pages; should rise as crawl budget allows.
- Check GSC "Page indexing" for "Crawled – currently not indexed" clusters (thin city/service pages — add content if so).
- Query performance (sitemap/listering page TTBFB) — server-rendered initial data must stay fast; if prisma call drifts, cache the city+property gets.