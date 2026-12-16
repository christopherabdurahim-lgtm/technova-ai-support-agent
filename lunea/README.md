# LUNÉA Parfumerie — immersive 3D perfume boutique

A navigable 3D luxury boutique built with React Three Fiber. Visitors enter from a Paris street through animated glass doors and shop inside the architecture itself: five rooms, 23 procedural perfume bottles, cinematic camera flights, and a product panel that opens beside the bottle you are inspecting.

LUNÉA, its fragrances, notes and prices are fictional. Checkout is a demo and charges nothing.

## Run it

```bash
cd lunea
npm install
npm run dev      # http://localhost:5173
npm run build    # static site in dist/, works from any sub-path
```

Requires a browser with WebGL 2.

## The experience

| Room | What makes it different |
| --- | --- |
| 00 The Entrance | Night street, black marble facade, glowing LUNÉA sign, pocket glass doors that slide open as you approach |
| 01 The Grand Gallery | Reflective black-marble floor with a gold compass inlay, a floating moon with gold orbits, glass vitrines and the hero flacon |
| 02 Salon Ivoire (women) | Ivory marble, warm skylight, gold-framed arches, a floral centrepiece, domed plinths |
| 03 Salon Noir (men) | Black marble, brushed steel fins, cold light bars, a suspended steel ring, lit monolith niches |
| 04 Le Cabinet (niche) | Herringbone oak, wood panelling, an archive wall of amber bottles, pendant lamps, glass cloches |
| 05 La Chambre Céleste (exclusive) | Midnight velvet, a starry ceiling, a halo of light, numbered limited editions under glass |

- **Intro**: dark screen, a golden light, the logo assembling letter by letter, then *Enter the experience*. The camera approaches the facade, the doors open and you walk in. *Skip intro* is always there, and the intro plays only once (remembered in `localStorage`).
- **Loader**: real staged progress (fonts, procedural textures, floor, shader warm-up) so the intro never stutters.
- **Guided mode**: curated viewpoints with mouse parallax, previous/next, an autoplay tour, keyboard arrows, and swipe on touch screens.
- **Free mode**: orbit, zoom and WASD/arrow-key walking, clamped inside each room so the camera never passes through walls; golden floor rings lead through doorways.
- **Flights between rooms** follow door-to-door routes (Catmull-Rom splines eased with GSAP), so the camera always passes through doorways.
- **Hover a bottle**: gold outline, name tag, pulsing ring, brighter display beam.
- **Click a bottle**: the camera flies to it, the room dims, a key light follows the pointer, the bottle lifts and slowly turns. Drag to rotate and tilt, scroll or pinch to zoom. The panel shows brand, name, concentration, description, price per volume, notes pyramid (revealed with ScrollTrigger), flacon details, bag and wishlist.
- **Hidden pieces**: three extra fragrances are tucked away (one is outside on the street). Finding them unlocks them in the collection index.
- **Collection index**: a typographic list of every fragrance, an accessible alternative to wandering.
- **Bag and wishlist** persist in `localStorage`.
- **Sound**: an optional ambient chord and glass-like cues, synthesised with Web Audio after the visitor opts in. No audio files.
- **Deep links**: `#room-women`, `#fragrance-onyx`.
- **Quality tiers**: touch devices and low-core machines get a lighter renderer (no reflector floor or post-processing, cheaper glass); `PerformanceMonitor` drops to it automatically when frames suffer.

## How it is built

Everything in the scene is generated in code: there are no 3D model or texture downloads, so nothing can fail to load.

```
src/
  data/world.js        rooms, doors, display stations (layout in metres)
  data/products.js     the collection
  lib/textures.js      canvas-generated marble, wood, floor plan, labels, signage
  lib/materials.js     shared PBR materials, UV-scaled boxes
  lib/anchors.js       product positions and inspection camera poses
  lib/audio.js         Web Audio ambience and cues
  scene/Bottle.jsx     7 procedural flacon shapes: transmissive glass, liquid, caps, labels
  scene/Displays.jsx   vitrines, plinths, monoliths, apothecary cabinets, relic cases + interaction
  scene/Architecture.jsx  rooms, facade, doors, decor, lights, focus dimming
  scene/CameraRig.jsx  intro, guided/free navigation, routing, collisions, inspection input
  scene/Atmosphere.jsx dust particles, focus lights, doorway markers
  scene/Experience.jsx canvas, environment light-forms, post-processing, shader warm-up
  ui/                  loader, intro, HUD, product panel, bag, index, toasts (Framer Motion)
```

Stack: Three.js, React Three Fiber, drei, @react-three/postprocessing, GSAP + ScrollTrigger, Framer Motion, Zustand, Vite. Fonts (Cormorant Garamond, Jost) are bundled via Fontsource.
