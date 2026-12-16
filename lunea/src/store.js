import { create } from 'zustand'
import { PRODUCT_BY_ID, HIDDEN_IDS } from './data/products'

const LS = 'lunea:v1'
function load() {
  try {
    return JSON.parse(localStorage.getItem(LS)) || {}
  } catch {
    return {}
  }
}
const saved = load()

function isLowEnd() {
  if (typeof window === 'undefined') return false
  const coarse = window.matchMedia?.('(pointer: coarse)').matches
  const small = Math.min(window.innerWidth, window.innerHeight) < 600
  const cores = navigator.hardwareConcurrency || 8
  return coarse || small || cores <= 4
}

export const isTouch = typeof window !== 'undefined' && window.matchMedia?.('(pointer: coarse)').matches
export const reducedMotion = typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches

export const useStore = create((set, get) => ({
  phase: 'loading', // loading -> intro -> entering -> explore
  progress: 0,
  progressLabel: 'Opening the doors',
  introSeen: !!saved.introSeen,

  quality: isLowEnd() ? 'low' : 'high',
  mode: isTouch ? 'guided' : 'guided',
  room: 'entrance',
  travelling: false,
  request: null, // { kind: 'room' | 'product', id, nonce }

  hovered: null,
  focused: null,
  discovered: saved.discovered || [],
  justDiscovered: null,

  bag: saved.bag || [],
  wishlist: saved.wishlist || [],
  bagOpen: false,
  indexOpen: false,
  checkoutNote: false,
  sound: false,
  autoplay: false,

  setProgress: (progress, progressLabel) => set((s) => ({ progress, progressLabel: progressLabel ?? s.progressLabel })),
  setPhase: (phase) => set({ phase }),
  setQuality: (quality) => set({ quality }),
  setMode: (mode) => set({ mode, autoplay: mode === 'guided' ? get().autoplay : false }),
  setHovered: (hovered) => set({ hovered }),
  setRoom: (room) => set({ room }),
  setTravelling: (travelling) => set({ travelling }),
  toggleSound: () => set((s) => ({ sound: !s.sound })),
  setAutoplay: (autoplay) => set({ autoplay }),
  setBagOpen: (bagOpen) => set({ bagOpen, indexOpen: false }),
  setIndexOpen: (indexOpen) => set({ indexOpen, bagOpen: false }),
  setCheckoutNote: (checkoutNote) => set({ checkoutNote }),

  markIntroSeen: () => {
    set({ introSeen: true })
    persist()
  },

  goToRoom: (id) => set({ request: { kind: 'room', id, nonce: Math.random() }, focused: null }),
  focusProduct: (id) => {
    const s = get()
    const p = PRODUCT_BY_ID[id]
    let { discovered, justDiscovered } = s
    if (p?.hidden && !discovered.includes(id)) {
      discovered = [...discovered, id]
      justDiscovered = id
    }
    // travelling is set here, not only when the camera rig starts its flight, so the product panel
    // waits for the camera to arrive instead of opening on the click
    set({ focused: id, hovered: null, discovered, justDiscovered, autoplay: false, travelling: true, request: { kind: 'product', id, nonce: Math.random() } })
    persist()
  },
  clearJustDiscovered: () => set({ justDiscovered: null }),
  closeFocus: () => {
    const { room } = get()
    set({ focused: null, request: { kind: 'room', id: room, nonce: Math.random(), fromFocus: true } })
  },

  addToBag: (id, size) => {
    set((s) => {
      const i = s.bag.findIndex((l) => l.id === id && l.size === size)
      const bag = [...s.bag]
      if (i >= 0) bag[i] = { ...bag[i], qty: bag[i].qty + 1 }
      else bag.push({ id, size, qty: 1 })
      return { bag }
    })
    persist()
  },
  setQty: (id, size, qty) => {
    set((s) => ({ bag: s.bag.map((l) => (l.id === id && l.size === size ? { ...l, qty } : l)).filter((l) => l.qty > 0) }))
    persist()
  },
  toggleWish: (id) => {
    set((s) => ({ wishlist: s.wishlist.includes(id) ? s.wishlist.filter((w) => w !== id) : [...s.wishlist, id] }))
    persist()
  },
}))

function persist() {
  const { bag, wishlist, discovered, introSeen } = useStore.getState()
  try {
    localStorage.setItem(LS, JSON.stringify({ bag, wishlist, discovered, introSeen }))
  } catch {
    /* storage unavailable */
  }
}

export const HIDDEN_TOTAL = HIDDEN_IDS.length

// Mutable per-frame values shared between scene components without re-rendering React.
export const fx = {
  dim: 0, // 0 normal, 1 focus mode (environment darkened)
  doors: 0, // 0 closed, 1 open
  focusPos: [0, 0, 0],
  spin: 0, // user drag rotation of the focused bottle
  spinVel: 0,
  tilt: 0,
  zoom: 1,
  pointer: [0, 0],
}
