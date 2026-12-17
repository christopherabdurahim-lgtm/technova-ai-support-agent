/**
 * Procedural 2x2 twill carbon-fibre weave, drawn once to a canvas.
 * Used as a WebGL texture (wing, splitter) and as a CSS background.
 */
let cached: HTMLCanvasElement | null = null

export function carbonCanvas(size = 256): HTMLCanvasElement {
  if (cached) return cached
  const c = document.createElement('canvas')
  c.width = c.height = size
  const g = c.getContext('2d')!
  g.fillStyle = '#060606'
  g.fillRect(0, 0, size, size)
  const cells = 16
  const s = size / cells
  for (let y = 0; y < cells; y++) {
    for (let x = 0; x < cells; x++) {
      // twill: tows alternate direction on a diagonal staircase
      const horizontal = Math.floor((x + y) / 2) % 2 === 0
      const grad = horizontal
        ? g.createLinearGradient(0, y * s, 0, y * s + s)
        : g.createLinearGradient(x * s, 0, x * s + s, 0)
      grad.addColorStop(0, '#0b0b0c')
      grad.addColorStop(0.5, horizontal ? '#2a2a2e' : '#1c1c20')
      grad.addColorStop(1, '#0b0b0c')
      g.fillStyle = grad
      g.fillRect(x * s + 0.5, y * s + 0.5, s - 1, s - 1)
      // fibre striations
      g.strokeStyle = 'rgba(255,255,255,0.035)'
      g.lineWidth = 1
      for (let i = 1; i < 4; i++) {
        g.beginPath()
        if (horizontal) {
          g.moveTo(x * s, y * s + (i * s) / 4)
          g.lineTo(x * s + s, y * s + (i * s) / 4)
        } else {
          g.moveTo(x * s + (i * s) / 4, y * s)
          g.lineTo(x * s + (i * s) / 4, y * s + s)
        }
        g.stroke()
      }
    }
  }
  cached = c
  return c
}

let url: string | null = null
export function carbonDataURL() {
  if (!url) url = carbonCanvas().toDataURL('image/png')
  return url
}
