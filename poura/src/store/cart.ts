import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import { productById, type ProductId } from '../data/products'

export interface CartLine {
  key: string
  id: ProductId
  option: string
  unitPrice: number
  qty: number
}

interface CartState {
  lines: CartLine[]
  open: boolean
  detail: ProductId | null
  bump: number
  add: (id: ProductId, option?: string, qty?: number) => void
  setQty: (key: string, qty: number) => void
  remove: (key: string) => void
  clear: () => void
  setOpen: (open: boolean) => void
  showDetail: (id: ProductId | null) => void
}

export const useCart = create<CartState>()(
  persist(
    (set) => ({
      lines: [],
      open: false,
      detail: null,
      bump: 0,
      add: (id, option, qty = 1) =>
        set((s) => {
          const p = productById(id)
          const opt = p.options.find((o) => o.label === option) ?? p.options[0]
          const key = `${id}:${opt.label}`
          const existing = s.lines.find((l) => l.key === key)
          const lines = existing
            ? s.lines.map((l) => (l.key === key ? { ...l, qty: l.qty + qty } : l))
            : [...s.lines, { key, id, option: opt.label, unitPrice: p.price + opt.delta, qty }]
          return { lines, bump: s.bump + 1 }
        }),
      setQty: (key, qty) =>
        set((s) => ({
          lines: qty <= 0 ? s.lines.filter((l) => l.key !== key) : s.lines.map((l) => (l.key === key ? { ...l, qty } : l)),
        })),
      remove: (key) => set((s) => ({ lines: s.lines.filter((l) => l.key !== key) })),
      clear: () => set({ lines: [] }),
      setOpen: (open) => set({ open }),
      showDetail: (detail) => set({ detail }),
    }),
    { name: 'poura-cart', partialize: (s) => ({ lines: s.lines }) },
  ),
)

export const cartCount = (lines: CartLine[]) => lines.reduce((n, l) => n + l.qty, 0)
export const cartTotal = (lines: CartLine[]) => lines.reduce((n, l) => n + l.qty * l.unitPrice, 0)
