// World layout. Units are metres. +Z points from the boutique towards the street.

export const ROOMS = {
  entrance: {
    id: 'entrance',
    index: '00',
    name: 'The Entrance',
    subtitle: 'Rue de la Lune, Paris',
    line: 'Behind the glass, a world of fine fragrances waits in the dark.',
    bounds: [-16, 16, 14, 46],
    height: 14,
    view: { pos: [0, 2.3, 32], target: [0, 3.4, 14] },
    door: [0, 14],
    accent: '#d8b77a',
  },
  gallery: {
    id: 'gallery',
    index: '01',
    name: 'The Grand Gallery',
    subtitle: 'Main perfume gallery',
    line: 'Five signatures of the house, held in glass beneath the moon.',
    bounds: [-14, 14, -14, 14],
    height: 9,
    view: { pos: [0, 2.1, 10.4], target: [0, 2.2, -4] },
    door: [0, 14],
    accent: '#d8b77a',
  },
  women: {
    id: 'women',
    index: '02',
    name: 'Salon Ivoire',
    subtitle: "Women's fragrances",
    line: 'Warm light, white petals and the softest florals of the collection.',
    bounds: [14, 32, -9, 9],
    height: 7,
    view: { pos: [15.7, 2.15, 0], target: [27, 1.4, 0] },
    door: [14, 0],
    accent: '#f1d9b5',
  },
  men: {
    id: 'men',
    index: '03',
    name: 'Salon Noir',
    subtitle: "Men's fragrances",
    line: 'Black marble, brushed steel and woods that leave a trace.',
    bounds: [-32, -14, -9, 9],
    height: 7,
    view: { pos: [-15.7, 2.15, 0], target: [-27, 1.4, 0] },
    door: [-14, 0],
    accent: '#a9bcd6',
  },
  niche: {
    id: 'niche',
    index: '04',
    name: 'Le Cabinet',
    subtitle: 'Niche perfume room',
    line: 'A darker study of rare woods, resins and quiet obsessions.',
    bounds: [-15, -1, -30, -14],
    height: 6.5,
    view: { pos: [-8, 1.9, -16.6], target: [-8, 1.3, -26] },
    door: [-8, -14],
    accent: '#c98d4f',
  },
  exclusive: {
    id: 'exclusive',
    index: '05',
    name: 'La Chambre Céleste',
    subtitle: 'Exclusive collection',
    line: 'Limited editions, numbered by hand, lit like relics.',
    bounds: [1, 15, -30, -14],
    height: 8,
    view: { pos: [8, 2.1, -16.6], target: [8, 1.6, -26] },
    door: [8, -14],
    accent: '#e9e3d4',
  },
}

export const ROOM_ORDER = ['entrance', 'gallery', 'women', 'men', 'niche', 'exclusive']

// Doorways cut into walls. side: which wall of the room it belongs to.
export const DOORS = {
  gallery: [
    { side: 's', at: 0, width: 4.4, height: 5.2 },
    { side: 'e', at: 0, width: 4, height: 4.6 },
    { side: 'w', at: 0, width: 4, height: 4.6 },
    { side: 'n', at: -8, width: 3.4, height: 4.2 },
    { side: 'n', at: 8, width: 3.4, height: 4.2 },
  ],
  women: [{ side: 'w', at: 0, width: 4, height: 4.6 }],
  men: [{ side: 'e', at: 0, width: 4, height: 4.6 }],
  niche: [{ side: 's', at: -8, width: 3.4, height: 4.2 }],
  exclusive: [{ side: 's', at: 8, width: 3.4, height: 4.2 }],
}

// Display stations. rot is the Y rotation; the display front faces (sin rot, 0, cos rot).
// top: height of the surface the bottle stands on.
export const DISPLAYS = [
  // Grand gallery
  { id: 'g-hero', room: 'gallery', type: 'hero', pos: [0, -3.2], rot: 0, top: 1.12, product: 'lunea-no1', scale: 1.9 },
  { id: 'g-w1', room: 'gallery', type: 'vitrine', pos: [-11.6, -7], rot: Math.PI / 2, top: 1.05, product: 'nuit-de-velours' },
  { id: 'g-w2', room: 'gallery', type: 'vitrine', pos: [-11.6, 6.5], rot: Math.PI / 2, top: 1.05, product: 'eclat-solaire' },
  { id: 'g-e1', room: 'gallery', type: 'vitrine', pos: [11.6, -7], rot: -Math.PI / 2, top: 1.05, product: 'brume-d-argent' },
  { id: 'g-e2', room: 'gallery', type: 'vitrine', pos: [11.6, 6.5], rot: -Math.PI / 2, top: 1.05, product: 'or-liquide' },
  // Women
  { id: 'w-1', room: 'women', type: 'ivory', pos: [27.5, -7.6], rot: 0, top: 1.05, product: 'pivoine-poudree' },
  { id: 'w-2', room: 'women', type: 'ivory', pos: [30.9, -3.6], rot: -Math.PI / 2, top: 1.05, product: 'jardin-de-minuit' },
  { id: 'w-3', room: 'women', type: 'ivory', pos: [30.9, 3.6], rot: -Math.PI / 2, top: 1.05, product: 'rose-celeste' },
  { id: 'w-4', room: 'women', type: 'ivory', pos: [27.5, 7.6], rot: Math.PI, top: 1.05, product: 'fleur-d-opale' },
  // Men
  { id: 'm-1', room: 'men', type: 'monolith', pos: [-27.5, 7.7], rot: Math.PI, top: 1.1, product: 'onyx' },
  { id: 'm-2', room: 'men', type: 'monolith', pos: [-31.15, 3.6], rot: Math.PI / 2, top: 1.1, product: 'fer-et-cuir' },
  { id: 'm-3', room: 'men', type: 'monolith', pos: [-31.15, -3.6], rot: Math.PI / 2, top: 1.1, product: 'tempete' },
  { id: 'm-4', room: 'men', type: 'monolith', pos: [-27.5, -7.7], rot: 0, top: 1.1, product: 'vetiver-noir' },
  // Niche
  { id: 'n-1', room: 'niche', type: 'apothecary', pos: [-13.4, -19.6], rot: Math.PI / 2, top: 1.02, product: 'encens-sacre' },
  { id: 'n-2', room: 'niche', type: 'apothecary', pos: [-13.4, -25.6], rot: Math.PI / 2, top: 1.02, product: 'oud-imperial' },
  { id: 'n-3', room: 'niche', type: 'apothecary', pos: [-2.6, -19.6], rot: -Math.PI / 2, top: 1.02, product: 'tabac-blond' },
  { id: 'n-4', room: 'niche', type: 'apothecary', pos: [-2.6, -25.6], rot: -Math.PI / 2, top: 1.02, product: 'ambre-fossile' },
  // Exclusive
  { id: 'x-1', room: 'exclusive', type: 'relic', pos: [4.2, -23.2], rot: 0.35, top: 1.15, product: 'eclipse' },
  { id: 'x-2', room: 'exclusive', type: 'relic', pos: [8, -26.2], rot: 0, top: 1.15, product: 'couronne-de-lune', scale: 1.25 },
  { id: 'x-3', room: 'exclusive', type: 'relic', pos: [11.8, -23.2], rot: -0.35, top: 1.15, product: 'poussiere-d-etoiles' },
  // Hidden pieces — no furniture, placed in corners to be discovered
  { id: 'h-1', room: 'niche', type: 'hidden', pos: [-13.6, -28.6], rot: 0.7, top: 0.42, product: 'secret-de-l-alchimiste' },
  { id: 'h-2', room: 'men', type: 'hidden', pos: [-31.25, -5.25], rot: Math.PI / 2, top: 2.55, product: 'minuit-zero' },
  { id: 'h-3', room: 'entrance', type: 'hidden', pos: [13.2, 16.4], rot: -0.6, top: 0.3, product: 'lune-perdue' },
]

export function displayFront(d) {
  return [Math.sin(d.rot), 0, Math.cos(d.rot)]
}

export function roomAt(x, z) {
  for (const id of ROOM_ORDER) {
    const [x0, x1, z0, z1] = ROOMS[id].bounds
    if (x >= x0 && x <= x1 && z >= z0 && z <= z1) return id
  }
  return null
}
