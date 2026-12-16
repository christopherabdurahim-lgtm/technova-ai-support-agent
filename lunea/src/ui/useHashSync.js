import { useEffect, useRef } from 'react'
import { useStore } from '../store'
import { ROOMS } from '../data/world'
import { PRODUCT_BY_ID } from '../data/products'

// Keeps the address bar in step with the visit: #room-women, #fragrance-onyx
export function useHashSync() {
  const phase = useStore((s) => s.phase)
  const room = useStore((s) => s.room)
  const focused = useStore((s) => s.focused)
  const consumed = useRef(false)

  useEffect(() => {
    if (phase !== 'explore' || consumed.current) return
    consumed.current = true
    const m = /^#(room|fragrance)-([a-z0-9-]+)$/.exec(location.hash || '')
    const [, kind, id] = m || []
    if (kind === 'room' && ROOMS[id] && id !== 'gallery') setTimeout(() => useStore.getState().goToRoom(id), 400)
    if (kind === 'fragrance' && PRODUCT_BY_ID[id] && !PRODUCT_BY_ID[id].hidden) setTimeout(() => useStore.getState().focusProduct(id), 400)
  }, [phase])

  useEffect(() => {
    if (phase !== 'explore' || !consumed.current) return
    const h = focused ? `#fragrance-${focused}` : `#room-${room}`
    if (location.hash !== h) history.replaceState(null, '', h)
  }, [phase, room, focused])
}
