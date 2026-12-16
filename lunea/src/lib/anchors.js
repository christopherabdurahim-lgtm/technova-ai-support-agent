import { DISPLAYS, displayFront } from '../data/world'

export const BOTTLE_SCALE = 1.45

// Where each product sits in the world and which way its display faces.
export const ANCHORS = Object.fromEntries(
  DISPLAYS.map((d) => {
    const scale = BOTTLE_SCALE * (d.scale || 1)
    const front = displayFront(d)
    const center = [d.pos[0], d.top + 0.13 * scale, d.pos[1]]
    return [d.product, { display: d, room: d.room, scale, front, center }]
  }),
)

// Camera placement for inspecting a product. zoom: 0.55 (close) … 1.6 (far)
export function focusPose(id, zoom = 1, portrait = false) {
  const a = ANCHORS[id]
  const dist = (0.74 + 0.2 * a.scale) * zoom * (portrait ? 1.5 : 1)
  const [cx, cy, cz] = a.center
  const [fx, , fz] = a.front
  const pos = [cx + fx * dist, cy + 0.06 * a.scale, cz + fz * dist]
  // Shift the look target sideways so the bottle sits left of the product panel (desktop),
  // or down so it sits above the bottom sheet (portrait).
  const side = [fz, 0, -fx] // right-hand vector of the viewer
  const shift = portrait ? 0 : -0.22 * dist
  const target = [cx - side[0] * shift, cy - (portrait ? 0.32 * dist : 0), cz - side[2] * shift]
  return { pos, target }
}
