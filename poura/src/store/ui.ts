import { create } from 'zustand'

interface UIState {
  ready: boolean
  guide: boolean
  search: boolean
  menu: boolean
  setReady: (v: boolean) => void
  setGuide: (v: boolean) => void
  setSearch: (v: boolean) => void
  setMenu: (v: boolean) => void
}

export const useUI = create<UIState>()((set) => ({
  ready: false,
  guide: false,
  search: false,
  menu: false,
  setReady: (ready) => set({ ready }),
  setGuide: (guide) => set({ guide }),
  setSearch: (search) => set({ search }),
  setMenu: (menu) => set({ menu }),
}))
