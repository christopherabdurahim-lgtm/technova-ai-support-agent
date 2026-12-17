# POURA: The Art of Coffee

A cinematic, scroll-driven coffee brand site. As you scroll, the camera follows one
continuous shot: beans fall through a grinder, across the section edge and into a
pour-over dripper. A kettle tips and the carafe fills, then a wave of coffee washes the
scene into a steaming stoneware mug. It ends on a horizontally scrolling product
collection with a working cart.

**Stack:** React 19, Vite, TypeScript, Tailwind CSS v4, GSAP (ScrollTrigger, SplitText),
Lenis, Three.js with React Three Fiber and drei, and Zustand.

```bash
npm install
npm run dev       # http://localhost:5173
npm run build     # type-check + production build into dist/
```

## Reference breakdown

The reference video is a 12-second laptop mock-up of a "POUR / PLAY · Specialty coffee" site.
It has three scenes, which this build reproduces:

| Reference | In POURA |
| --- | --- |
| **GRIND**: cream background, chunky geometric headline on the left, paragraph and dark pill button, carousel arrows, a steel grinder with a glass hopper on the right, beans falling into it, a giant retro serif word behind the product | Same layout. The grinder, hopper, falling beans and dial are procedural 3D. The giant word *Moulu* drifts sideways with scroll. The arrows jump between chapters. |
| The section scrolls up and beans keep falling from the grinder **across the section boundary** into the next scene | The 3D stations sit exactly one screen apart and the camera cranes by one screen while the DOM background slides by 100vh, so the objects travel with their sections. The bean stream bridges the seam. |
| **POUR**: terracotta background, gooseneck kettle at the top right pouring into a V60 dripper on a glass server, steam, giant word behind | The kettle glides in and tips. The stream is a Bézier-bent shader that follows the spout. The coffee bed blooms and darkens, the server fills, and the steam rises. All of it is tied to scroll. |
| A translucent **amber liquid wave** sweeps up in front of the scene into **SIP** | An SVG amber wave crosses in front of the 3D while the camera cranes to the next station. |
| **SIP**: glazed stoneware mug on a table, steam, "FIND YOUR CUP" button, product cards (Origin / Flavor / Roast) flying in around the mug in 3D, pagination dots | A mug with a procedural drip glaze rises and turns. Three glass cards fly in with 3D rotation and float with the cursor. Each opens its product. |
| Fixed nav (logo, links, "Shop now" pill, search, cart badge) and a round chat button at the bottom right | Nav colours follow the section underneath, and the nav hides on scroll down. Search and the cart drawer both work. The round button opens a V60 brew guide. |

## How it works

- **One master timeline.** `src/components/Story.tsx` pins a 100vh stage for 8.5
  screens and scrubs a single GSAP timeline. The timeline animates the DOM layers
  (section backgrounds, giant words, SplitText reveals, the wave, the cards) and a
  plain state object (`src/lib/story.ts`: crane, dolly, orbit, bean flow, kettle tilt,
  fill, steam…). The R3F frame loop reads that object and damps it, so the 3D and DOM
  can never drift apart.
- **Layering.** The story renders into its own canvas inside the pinned stage, between
  the background layers and the text, wave and cards. The collection uses one fixed
  canvas with a drei `<View>` per product.
- **Scroll-scrubbed physics.** Each falling bean's position is a pure function of scroll
  progress plus a slow time drift. Scrolling back sends the beans back up, and when you
  stop scrolling they hang in the air.
- **No downloaded assets.** Every object is procedural: lathe-turned vessels, tapered
  tube spouts and handles, an instanced bean with a crease, canvas-painted glaze,
  latte art and bag labels, and custom glass, steam and stream shaders. Studio
  lighting comes from drei Lightformers, so nothing loads at runtime besides the
  bundled fonts (Fraunces and Bricolage Grotesque via Fontsource).
- **Mobile.** On portrait screens the camera moves back, the objects shift below the
  text, and the feed beans start just above the hopper. The card layout also changes.
  The scroll storytelling stays the same.
- **Accessibility.** `prefers-reduced-motion` turns off smooth scrolling and shortens the
  loader. Drawers close with Esc and focus their first control.

## Structure

```
src/
  components/   Story (pinned scenes), Collection (horizontal shop), Nav, Loader, Cursor,
                CartDrawer, ProductDrawer, Search, BrewGuide, Footer, SipCards
  three/        StoryScene, models/ (Grinder, Kettle, Dripper, Mug, Beans, Steam, Stream),
                products/ (espresso, latte, cappuccino, bag), geometry, shaders, textures
  lib/          scroll (Lenis + ScrollTrigger), story state, nav theme
  store/        cart (persisted in localStorage), ui
  data/         products
```

The checkout is a demo: "Place order" shows a confirmation and takes no payment.
