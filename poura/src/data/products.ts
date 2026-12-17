export type ProductId = 'espresso' | 'latte' | 'cappuccino' | 'beans'

export interface Product {
  id: ProductId
  index: string
  name: string
  short: string
  tagline: string
  description: string
  price: number
  unit: string
  origin: string
  process: string
  roast: number // 0..1 light → dark
  notes: { label: string; value: number }[]
  options: { label: string; delta: number }[]
  accent: string
  tone: string
  giant: string
}

export const PRODUCTS: Product[] = [
  {
    id: 'espresso',
    index: '01',
    name: 'Signature Espresso',
    short: 'Espresso',
    tagline: 'Thirty seconds of everything.',
    description:
      'Our house blend pulled at 9 bar for 28 seconds. Thick hazelnut crema over a body of dark cocoa and stone fruit, finished with a slow caramel sweetness.',
    price: 4.5,
    unit: 'per cup',
    origin: 'Huila, Colombia · Sidama, Ethiopia',
    process: 'Washed & natural blend',
    roast: 0.72,
    notes: [
      { label: 'Body', value: 0.9 },
      { label: 'Sweetness', value: 0.7 },
      { label: 'Acidity', value: 0.35 },
    ],
    options: [
      { label: 'Single', delta: 0 },
      { label: 'Doppio', delta: 1.25 },
      { label: 'Ristretto', delta: 0.5 },
    ],
    accent: '#3b2016',
    tone: '#e9dccb',
    giant: 'Crema',
  },
  {
    id: 'latte',
    index: '02',
    name: 'Caramel Latte',
    short: 'Latte',
    tagline: 'Slow-cooked caramel, silk-steamed milk.',
    description:
      'A double shot layered over house-made burnt caramel and micro-foamed whole milk. Glass-served so you can watch the layers fall into each other.',
    price: 6.25,
    unit: 'per glass',
    origin: 'Minas Gerais, Brazil',
    process: 'Pulped natural',
    roast: 0.55,
    notes: [
      { label: 'Body', value: 0.65 },
      { label: 'Sweetness', value: 0.95 },
      { label: 'Acidity', value: 0.2 },
    ],
    options: [
      { label: 'Regular', delta: 0 },
      { label: 'Large', delta: 1 },
      { label: 'Oat milk', delta: 0.6 },
    ],
    accent: '#b5652a',
    tone: '#f1e2cc',
    giant: 'Caramel',
  },
  {
    id: 'cappuccino',
    index: '03',
    name: 'Classic Cappuccino',
    short: 'Cappuccino',
    tagline: 'One third espresso, one third milk, one third cloud.',
    description:
      'The Italian ratio, done properly. A ristretto base under velvet milk and a rosetta poured by hand, served in our stoneware cup.',
    price: 5.5,
    unit: 'per cup',
    origin: 'Huila, Colombia',
    process: 'Washed',
    roast: 0.6,
    notes: [
      { label: 'Body', value: 0.75 },
      { label: 'Sweetness', value: 0.6 },
      { label: 'Acidity', value: 0.4 },
    ],
    options: [
      { label: 'Classic', delta: 0 },
      { label: 'Dry', delta: 0 },
      { label: 'Oat milk', delta: 0.6 },
    ],
    accent: '#8c4d35',
    tone: '#efe3d2',
    giant: 'Mousse',
  },
  {
    id: 'beans',
    index: '04',
    name: 'Dark Roast Beans',
    short: 'Beans',
    tagline: 'Our darkest roast, for your own ritual.',
    description:
      'Roasted second crack and rested for ten days. Smoky dark chocolate, molasses and toasted walnut. Whole bean, valve-sealed the morning it ships.',
    price: 22,
    unit: '340 g bag',
    origin: 'Sumatra, Indonesia · Huehuetenango, Guatemala',
    process: 'Wet-hulled & washed',
    roast: 0.92,
    notes: [
      { label: 'Body', value: 0.95 },
      { label: 'Sweetness', value: 0.5 },
      { label: 'Acidity', value: 0.15 },
    ],
    options: [
      { label: '340 g', delta: 0 },
      { label: '1 kg', delta: 36 },
      { label: 'Ground', delta: 0 },
    ],
    accent: '#24140d',
    tone: '#e6d8c4',
    giant: 'Torréfié',
  },
]

export const productById = (id: ProductId) => PRODUCTS.find((p) => p.id === id)!

export const money = (n: number) =>
  new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(n)
