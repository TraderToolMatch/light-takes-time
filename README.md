# Light Takes Time

A Next.js App Router conversion of the supplied Claude experience. The original
Earth hero, 3D journeys, starfield, narration, ambient sound, controls and
educational content are preserved as React components and a bundled Three.js scene.

## Deploy to Vercel

1. Extract this ZIP. The project root is the folder containing `package.json`.
2. Upload that folder's contents to a new GitHub repository (include `app`,
   `components`, `lib`, `public`, and the configuration files).
3. In Vercel, choose **Add New → Project**, import the repository, and keep the
   **Next.js** preset. Use Node.js **24.x** (22.x also works).
4. Keep the install command as `npm install`, build command as `npm run build`,
   and the default output directory. Deploy.

No database, API keys, payment integration, or required environment variables.
Both donation links go directly to https://buymeacoffee.com/lighttakestime.
If connecting a custom domain, set `NEXT_PUBLIC_SITE_URL` to its complete HTTPS
URL in Vercel and redeploy. Otherwise Vercel's hostname is used for SEO metadata.

Vercel's Git import expects a repository, not a ZIP upload. Alternatively, with
the Vercel CLI installed, run `vercel` from this folder for a preview deployment.

## Run locally

Install Node.js 22 or newer, open a terminal in this folder, and run:

```sh
npm install
npm run dev
```

Open http://localhost:3000. For a production check:

```sh
npm test
npm run typecheck
npm run build
npm start
```

## Donation prompt

- The footer's left-hand credit is replaced by a support link. The existing
  right-hand “Website by Evan.” signature remains.
- After **120,001 milliseconds of visible-page time**, a small, dismissible
  support card explains that the project is free, ad-free and educational.
- Hidden-tab time does not count. The card appears once per browser tab session,
  including after refreshing once it has been shown. Before it appears, reloading
  starts the timer again.
- “Keep exploring”, the close button, or Escape dismisses it. It does not pause
  the journey or steal keyboard focus. Donations open in a separate tab.
- Only a sessionStorage flag is used; no analytics or ad scripts were added.

Edit `components/SupportPrompt.tsx` for wording and `lib/support-timer.mjs` for timing.

## Performance and compatibility

- Native React; no Claude editor runtime, duplicate React downloads, or CDN Three.js.
- Three.js and the scene are loaded only in the browser, in separate bundles.
- Compressed local WebP textures, with separate 1024-pixel versions on phones.
- Lower sphere detail, fewer background points, and capped drawing resolution on
  small screens. Drawing resolution adapts downward when frames are slow.
- The original procedural Milky Way is precomputed, avoiding expensive noise
  generation on visitors' devices.
- Rendering and ambient audio suspend while the tab is hidden. Playback catches
  up using elapsed time on return, so simulated light speed stays accurate.
- GPU objects, listeners and delayed callbacks are cleaned up on unmount.
- Reduced-motion support and an interactive simplified view if WebGL is unavailable
  or its graphics context is lost.
- Responsive controls, safe-area spacing, keyboard scrubbing and labelled controls.

The original Google Fonts remain, with system-font fallbacks and `display=swap`.
3D performance depends on the device and browser; older phones may use the
simplified view. See `VALIDATION.md` for the checks completed and their limits.

## Main files

| File | Purpose |
| --- | --- |
| `components/Experience.jsx` | Original interface, journey timing and controls |
| `lib/scene.js` | Original 3D scene, with resource and mobile optimizations |
| `components/SupportPrompt.tsx` | Donation card |
| `app/globals.css` | Original visual styling plus donation card styles |
| `public/tex` | Desktop and mobile textures |
| `public/stars.json` | Supplied star catalogue |
| `app/layout.tsx` | Page metadata, fonts and icons |

The scientific methodology and source credits remain on the page. See
`THIRD-PARTY-NOTICES.md` for asset attribution.
