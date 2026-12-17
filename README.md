# Light Takes Time

A Next.js App Router conversion of the supplied Claude experience. The original
Earth hero, 3D journeys, starfield, narration, ambient sound, controls and
educational content are preserved as React components and a bundled Three.js scene.

## Deploy to Vercel

1. Extract this ZIP. The project root is the folder containing `package.json`.
2. Upload all extracted files and folders to a new GitHub repository. Check that
   `package.json` is at the top level and that `public/tex/mobile` is included.
3. In Vercel, choose **Add New → Project**, import the repository, and keep the
   **Next.js** preset. Select Node.js **24.x**.
4. Keep the install command as `npm install`, build command as `npm run build`,
   and the default output directory. Deploy.

No database, API keys, payment integration, or required environment variables.
Both donation links go directly to https://buymeacoffee.com/lighttakestime.
Production uses https://lighttakestime.com/ for canonical links, social previews
and the six-page sitemap. The www hostname redirects at Vercel. The original
public Vercel alias redirects in next.config.mjs. Update both redirects when
changing the production hostname, along with the site URL in lib/site-url.ts.

The guide pages and simulator share lib/distances.json. After a production build,
run `node scripts/check-seo.mjs` to validate the crawlable pages and links.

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
- After **60,001 milliseconds of visible-page time**, a small, dismissible
  support card explains that the project is free, ad-free and educational.
- Hidden-tab time does not count. The card appears once per browser tab session,
  and stays dismissed across refreshes in that tab. The timer carries over across the simulator and route guides in that tab.
- “Keep exploring”, the close button, or Escape dismisses it. It does not pause
  the journey or steal keyboard focus. Donations open in a separate tab.
- The support card uses a session timer. Analytics is optional and disabled until acceptance.

## Analytics

The site's GA4 stream uses its Google-supplied Tag Manager container on the canonical domain.
Manage consent through Cookie settings in the footer. The tag is absent on /privacy.
The allowlist in lib/analytics.mjs limits event names and values. No pre-consent interactions are replayed.

Use journey_started → journey_progress (25, 50, 75) → arrival_reached for the simulator funnel.
Filter arrival_method to natural to exclude skips and scrubbing. Progress tracks simulation time,
including accelerated playback. Compare journey_route, playback_speed and view_mode.
Use support_shown and support_clicked with support_placement = prompt to measure the prompt.
A view counts once when at least half the panel enters a visible tab. Use Total users for people
and Event count for repeated clicks. Filter support_placement by prompt, footer or guide.
A click alone cannot confirm a donation. Check guide_launch, guide_opened and scroll_depth for reading behavior.
Only consenting visitors are represented. Do not initialize a second Google tag or enable automatic enhanced measurement without reviewing the policy.

### First-person and time dilation reports

- Use ride_entered → ride_speed_changed → arrival_reached (view_mode = ride) to explore preset use.
  A direct ride link counts on first playback. Switching cameras counts on entry.
  ride_exited measures explicit camera exits and Home, not closing a browser.
- Break down ride_speed_changed by previous_ship_speed, ship_speed and journey_stage.
  The four ship presets are 50%, 90%, 99% and 99.99%. Stage arrived means a whole-trip comparison.
  The speed at arrival is the final selected speed, not an average across the trip.
- ride_clock_changed tracks manual clock changes. ride_replay measures replay with the other clock.
  ride_clock is the new pace (ship or earth). A replay also counts in journey_restarted.
- interaction_source distinguishes camera_button, details, arrival, ride_link and other controls.
  time_dilation_opened measures links to the lab and ride_launch measures its return link to the ride.
- In the lab use relativity_speed_changed (preset or slider), relativity_play, relativity_pause,
  relativity_resume, relativity_complete, relativity_skip, relativity_zoom_in, relativity_zoom_out
  and relativity_formula_opened. Non-preset slider values use broad speed bands.
- To compare support interest, segment support_shown and support_clicked by view_mode and route.
  Settings describe the active simulation at each action. They do not prove a feature caused a click.

Edit `components/SupportPrompt.tsx` for wording and `lib/support-timer.mjs` for timing.

## Performance and compatibility

- Native React; no Claude editor runtime, duplicate React downloads, or CDN Three.js.
- Three.js and the scene are loaded only in the browser, in separate bundles.
- Compressed local WebP textures, with separate 1024-pixel versions on phones.
- Lower sphere detail, fewer background points, and capped drawing resolution on
  small screens. Drawing resolution adapts downward when frames are slow.
- Phones load a 56 KB catalogue of 9,412 stars. Larger screens get all 28,424.
- The original procedural Milky Way is precomputed, avoiding expensive noise
  generation on visitors' devices.
- Rendering and ambient audio suspend while the tab is hidden. Playback catches
  up using elapsed time on return, so simulated light speed stays accurate.
- GPU objects, listeners and delayed callbacks are cleaned up on unmount.
- Reduced-motion support and an interactive simplified view if WebGL is unavailable
  or its graphics context is lost.
- Responsive controls, safe-area spacing, keyboard scrubbing and labelled controls.

The original Google Fonts remain, with system-font fallbacks and `display=swap`.
3D performance depends on the device and browser. Older phones may use the
simplified view. See `VALIDATION.md` for the checks completed and their limits.

## Main files

| File | Purpose |
| --- | --- |
| `components/Experience.jsx` | Original interface, journey timing and controls |
| `lib/scene.js` | Original 3D scene, with resource and mobile optimizations |
| `components/SupportPrompt.tsx` | Donation card |
| `app/globals.css` | Original visual styling plus donation card styles |
| `public/tex` | Desktop and mobile textures |
| `data/stars.json` | Original catalogue. Run `npm run pack-stars` after editing it. |
| `public/stars*.bin` | Ready-to-serve star catalogues for phones and larger screens |
| `app/layout.tsx` | Page metadata, fonts and icons |

The scientific methodology and source credits remain on the page. See
`THIRD-PARTY-NOTICES.md` for asset attribution.

## Time dilation

The standalone /time-dilation experiment compares a 10-year Earth-frame interval
with ship proper time at a constant speed. Changing speed selects a new trip.
The angular map uses special-relativistic aberration for distant, fixed sources.
Positions use the star catalogue when available. Colours, brightness and the
diffuse galaxy are illustrative. No photon rest frame is assumed.
The first speed adjustment and each new replay use the existing consent gate.
