# NOIR — Spectre hypercar launch

A cinematic, scroll-driven launch site for a fictional ultra-luxury marque. Scrolling is the camera: one persistent WebGL car travels through six scenes while the page around it changes form. Some scenes are 3D shots, some are editorial spreads and one is a cockpit built in 2.5D.

NOIR, the Spectre and every figure on the site are fictional concept work. The car is generated in code (no model file), and the editorial photographs are real-time renders of that same car.

## Run it

```bash
cd noir
npm install
npm run dev      # http://localhost:5173
npm run build    # type-checks, then builds a static site in dist/ (works from any sub-path)
npm run preview
```

Requires a browser with WebGL 2.

## The film

| # | Scene | What scrolling does |
| --- | --- | --- |
| 01 | **The Arrival** | Letterbox bars open, a red blade of light sweeps the car, the camera dollies in. *BEYOND THE ORDINARY.* breaks apart word by word (each word leaves on its own axis, scale and blur) and the NOIR lockup forms. |
| 02 | **The Machine** | The camera orbits while the car turns: front three-quarter, profile, rear three-quarter, plan view. Anatomy markers track real points on the 3D body and open detail cards. Red light streaks slice the frame, and a blueprint overlay draws itself over the plan view. |
| 03 | **Design Philosophy** | A crimson iris, then a bone-white page wipes over. *FORM meets FURY.* rows drift against each other, then the page turns into a horizontal gallery: photographs open through masks, stacked photos drift in opposite directions, a carbon-fibre material study, and a crimson brush line drawn across the whole spread. The page lifts away to reveal the next shot. |
| 04 | **Performance** | The car at speed, side-on, in a tunnel of red streaks. 1,200 HP counts up, 0–100 counts *down* from 9.9 to 2.1 s, and 380 km/h fills a gauge, all locked to the scroll. |
| 05 | **The Interior** | An iris opens onto a layered cockpit (world, glass, dash, yoke). Each layer scales at its own rate, so it reads as a camera moving through the cabin. LEDs trace the dash, *THE FUTURE IS WITHIN.* projects onto the glass, and the camera dives into the central display, which switches off like a CRT. |
| 06 | **The Reveal** | Studio lights come up around a crimson halo. *NOT BUILT TO FOLLOW.* gives way to *BUILT TO LEAD.*, the wordmark draws itself, and the CTA appears. |

Around it: a loading screen that tracks real readiness (fonts plus the first WebGL frame), a custom cursor with labelled states, magnetic buttons, a scene-aware navigation readout, an animated menu overlay, a scene rail and progress bar, and a synthesised engine ambience that follows scroll speed (muted by default).

## How it is built

- **React 19 + TypeScript + Vite**, **Tailwind CSS 4**, **GSAP + ScrollTrigger**, **Lenis**, **React Three Fiber + drei + postprocessing**, **Framer Motion** (menu, hotspot cards, sound meter).
- **One story clock.** Every scene is a tall section with a sticky stage, overlapping the previous one by a viewport (`margin-top: -100svh`), so each scene choreographs its own entrance instead of being pushed in. Scene *i* plays while its stage is stuck, and the whole page reduces to one continuous number `s = i + progress` (`src/lib/scroll.ts`).
- **A shot list instead of tweens for 3D.** `src/three/keyframes.ts` lists camera, target, FOV, car yaw and every light against `s`. The rig samples it with easing and damps toward it each frame, so the 3D stays continuous in both scroll directions. Behind the opaque scenes (Design, Interior) the rig cuts to the next set-up unseen.
- **Scroll-scrubbed DOM timelines.** `useScene` builds one GSAP timeline per scene, normalised to a duration of 1, so tween positions read as scene progress.
- **Procedural car** (`src/three/car/geometry.ts`): a superellipse cross-section lofted along monotone-cubic profile curves (width, deck, fender crown, sill, wheel arches), plus a canopy loft, shark fin, airfoil wing, LED light tubes, lathed tyres and forged wheels. Studio reflections come from emissive light panels rendered once into a cube map, so nothing is downloaded.
- **No React work per frame.** Scroll, pointer and velocity live in a plain mutable object. Hotspot labels, readouts and progress bars are written straight to the DOM from the render loop or the GSAP ticker.

## Performance and accessibility

- three.js loads in its own chunk, in parallel with the UI. Images are small lazy-loaded WebP files.
- The canvas renders on demand and **stops rendering entirely** while an opaque scene covers it.
- On phones and touch devices: lower DPR, lighter car mesh, fewer particles and streaks, smaller environment map, no post-processing, no custom cursor. The camera widens its vertical FOV on narrow screens to keep the car framed.
- `prefers-reduced-motion`: native scrolling (no Lenis), no idle camera drift or grain animation, slower streaks, and a short loader.
- Real text everywhere: split headlines keep an `aria-label`. Buttons, dialogs and the menu are keyboard-reachable, and Esc closes the menu.

## Layout

```
src/
  App.tsx                 scene order, loader hand-off
  lib/        scroll.ts (Lenis + story clock), useScene.ts, state.ts, audio.ts, carbon.ts
  three/      Experience.tsx (canvas, rig, lights, streaks, dust), keyframes.ts, car/, StudioEnv, Floor
  components/ LoadingScreen, Navigation, CustomCursor, ScrollProgress, Magnetic,
              HeroScene, CarExperience, DesignSection, PerformanceSection, InteriorScene, FinalReveal, Footer
public/renders/           studio stills of the procedural car (regenerate with `npm run dev`, then open /?still=side|nose|wheel|wing|rear|front|top)
```
