# Verification

Checked on 12 December 2026 using Node.js 26.10.0 on macOS ARM64.

- The Next.js production build generated the home page, not-found page, robots.txt and sitemap.xml.
- TypeScript checks passed. All 19 automated tests passed.
- The server-rendered page includes the new donation link. The original left-hand credit is gone.
- Simulation tests cover timing, speed changes, seeking, replay, route switching and the simplified view.
- The support timer passes checks for visible time over two minutes, background tabs, session suppression, cleanup and blocked storage.
- The scene tests exercise both camera views and all four routes at 320×568, 390×844, 844×390, 768×1024 and 1440×900. They check Three.js scene and camera calculations with a substitute renderer. Separate checks confirm that the packed star positions, magnitudes and colour values match the original data.

## File sizes

| Asset | Original | Large screens | Phones |
| --- | ---: | ---: | ---: |
| Seven planet textures | 4,809,869 B | 2,407,066 B | 572,426 B |
| Star catalogue | 635,109 B | 170,544 B | 56,472 B |

The shared Milky Way image adds 57,366 bytes. These figures compare raw files. Actual transfers vary by route, caching and compression.

## Remaining checks

This environment blocked local hosting and visual preview. The build used matching locally installed dependencies because registry access was unavailable. A clean online install, WebGL rendering, browser audio, real-device frame rates and deployment have yet to be verified.

On a Vercel preview, check a phone in portrait and landscape, start a journey, try the timeline and sound controls, and leave the tab visible for just over two minutes. Verify that the coffee card can be dismissed and that both donation links open the intended profile.
