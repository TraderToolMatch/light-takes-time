# Validation

Completed on 9 December 2026 using Node.js 26.10.0 on macOS ARM64.

## Passed

- `npm test`: 12 tests, all passing.
- `npm run typecheck`: no TypeScript errors.
- `npm run build`: successful optimized Next.js production build; home page,
  not-found page, robots.txt and sitemap.xml generated as static content.
- Actual component server rendering: hero, all four arrival routes, desktop and
  narrow layouts, journey details, and simplified graphics fallback.
- Journey clock: real-time and accelerated playback, hidden-tab catch-up,
  pause/resume timing, bounded scrubbing, natural versus skipped arrival,
  route switching and replay.
- Support prompt: strictly more than two minutes, visible time only, once per
  session after showing, cleanup and unavailable sessionStorage.
- Footer points to the exact supplied Buy Me a Coffee address and the requested
  left-hand credit is removed.

## Asset sizes

| Planet textures | Total bytes |
| --- | ---: |
| Original JPEG files | 4,809,869 |
| Desktop WebP files, including precomputed sky | 2,464,432 |
| Phone planet WebP files | 572,426 |

Phone planet textures are 88.1% smaller than the originals. The phone Earth day,
night and cloud maps total 216,082 bytes. Textures load as needed for each route;
these totals are not the full page-transfer size or a measured speed score.

## Verification limits

The execution environment blocked a localhost server, and the browser policy
blocked opening a local HTML preview. Therefore visual layout, actual WebGL
rendering, real-device frame rates, browser audio, and live Vercel deployment were
not verified in this session. No Lighthouse score is claimed.

After deployment, check the hero and all routes on a phone and desktop, rotate the
phone, try the timeline and sound controls, and keep the tab visible for just over
two minutes to check the support card. Test dismissal, Escape, and its donation link.

Dependencies are pinned at the top level in package.json. Use `npm install` for
initial setup; the generated lockfile can then be committed to your repository.
