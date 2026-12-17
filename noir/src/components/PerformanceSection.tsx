import gsap from 'gsap'
import { useScene } from '../lib/useScene'

const SPECS = [
  { n: '01', from: 0, to: 1200, dec: 0, unit: 'HP', label: 'Combined output', note: 'Naturally aspirated V12 + three axial-flux motors. 1,150 Nm from 0 rpm.', comma: true },
  { n: '02', from: 9.9, to: 2.1, dec: 1, unit: 'SEC', label: '0–100 km/h', note: 'All-wheel torque vectoring puts every newton down before the first gear change.', comma: false },
  { n: '03', from: 0, to: 380, dec: 0, unit: 'KM/H', label: 'Top speed', note: 'Electronically unlimited. Aero transitions to low-drag mode above 300 km/h.', comma: false },
]
const SLOTS: [number, number][] = [
  [0.06, 0.34],
  [0.36, 0.63],
  [0.65, 0.92],
]

const fmt = (v: number, dec: number, comma: boolean) => {
  const s = v.toFixed(dec)
  return comma ? Number(s).toLocaleString('en-US') : s
}

/**
 * SCENE 04 — PERFORMANCE
 * The car at speed in a red-lit tunnel of streaks. Three figures roll up
 * (and one rolls down) in lock-step with the scroll.
 */
export function PerformanceSection() {
  const ref = useScene(3, (tl, root) => {
    const q = gsap.utils.selector(root)
    tl.fromTo(q('[data-perf-head] [data-unit]'), { yPercent: 110 }, { yPercent: 0, duration: 0.05, stagger: 0.003 }, 0.01)
      .fromTo(q('[data-glow]'), { opacity: 0 }, { opacity: 1, duration: 0.08 }, 0)
      .fromTo(q('[data-flash]'), { scaleX: 0, opacity: 1 }, { scaleX: 1, duration: 0.05, ease: 'power2.out' }, 0.02)
      .to(q('[data-flash]'), { opacity: 0, duration: 0.04 }, 0.07)

    SPECS.forEach((spec, i) => {
      const [a, b] = SLOTS[i]
      const slot = q(`[data-spec="${i}"]`)[0] as HTMLElement
      const num = slot.querySelector('[data-num]') as HTMLElement
      const counter = { v: spec.from }
      const write = () => (num.textContent = fmt(counter.v, spec.dec, spec.comma))
      write()
      tl.fromTo(slot.querySelectorAll('[data-in]'), { yPercent: 105 }, { yPercent: 0, duration: 0.05, stagger: 0.008, ease: 'power3.out' }, a)
        .fromTo(slot.querySelector('[data-note]'), { opacity: 0, y: 20 }, { opacity: 1, y: 0, duration: 0.04 }, a + 0.03)
        .fromTo(counter, { v: spec.from }, { v: spec.to, duration: (b - a) * 0.62, ease: 'power2.out', onUpdate: write }, a + 0.02)
        .fromTo(num, { filter: 'blur(6px)' }, { filter: 'blur(0px)', duration: (b - a) * 0.62, ease: 'power3.in' }, a + 0.02)
        .fromTo(q(`[data-seg="${i}"]`), { scaleX: 0 }, { scaleX: 1, duration: b - a }, a)
      if (i === 2) {
        tl.fromTo(q('[data-gauge]'), { strokeDashoffset: 1 }, { strokeDashoffset: 0.25, duration: (b - a) * 0.62, ease: 'power2.out' }, a + 0.02)
          .fromTo(q('[data-gauge-wrap]'), { opacity: 0, scale: 0.85 }, { opacity: 1, scale: 1, duration: 0.05 }, a)
      }
      if (i === 1) {
        // crimson slab sweeps across behind the figure
        tl.fromTo(q('[data-slab]'), { x: '-80vw' }, { x: '0vw', duration: 0.06, ease: 'power3.out' }, a)
          .to(q('[data-slab]'), { x: '110vw', duration: 0.06, ease: 'power3.in' }, b - 0.05)
      }
      if (i < SPECS.length - 1) {
        tl.to(slot.querySelectorAll('[data-in]'), { yPercent: -105, duration: 0.04, stagger: 0.006, ease: 'power3.in' }, b - 0.03)
          .to(slot.querySelector('[data-note]'), { opacity: 0, duration: 0.03 }, b - 0.03)
      }
    })
    tl.to(q('[data-perf-ui]'), { opacity: 0, duration: 0.05 }, 0.94)
  })

  return (
    <section ref={ref} id="performance" className="scene z-[4]" style={{ height: '520svh' }} aria-label="Performance">
      <div className="stage">
        {/* red & black environment */}
        <div data-glow className="pointer-events-none absolute inset-0">
          <div className="absolute inset-x-0 bottom-0 h-[45vh] bg-[linear-gradient(to_top,rgba(125,5,18,0.55),transparent)]" />
          <div className="absolute inset-y-0 left-0 w-[30vw] bg-[linear-gradient(to_right,rgba(5,5,5,0.85),transparent)]" />
          <div className="absolute inset-x-0 top-0 h-[30vh] bg-[linear-gradient(to_bottom,rgba(5,5,5,0.9),transparent)]" />
        </div>
        <div data-slab className="pointer-events-none absolute left-0 top-[15vh] h-[30vh] w-[72vw] bg-crimson mix-blend-multiply md:w-[56vw]" />
        <div data-flash className="pointer-events-none absolute left-0 top-1/2 h-px w-full origin-left bg-ember shadow-[0_0_40px_8px_rgba(224,16,42,0.6)]" />

        <div data-perf-ui className="absolute inset-0">
          <div className="absolute left-5 right-5 top-24 flex items-start justify-between md:left-10 md:right-24 md:top-28">
            <h2 data-perf-head className="font-display text-[8vw] uppercase leading-none md:text-[3.2vw]">
              <span className="split-mask"><span data-unit className="split-unit chrome">Raw</span></span>{' '}
              <span className="split-mask"><span data-unit className="split-unit chrome-red">performance</span></span>
            </h2>
            <p className="mono-label hidden text-right text-[10px] text-steel md:block">
              Concept specifications
              <br />
              Spectre · Track mode
            </p>
          </div>

          {SPECS.map((s, i) => (
            <div key={s.n} data-spec={i} className="absolute left-5 top-[22vh] md:left-10 md:top-[18vh]">
              <div className="flex items-center gap-4">
                <span className="split-mask"><span data-in className="split-unit mono-label text-crimson">{s.n} / 03</span></span>
                <span className="split-mask"><span data-in className="split-unit mono-label text-silver/80">{s.label}</span></span>
              </div>
              <div className="flex items-end gap-3 md:gap-5">
                <span className="split-mask">
                  <span data-in className="split-unit">
                    <span data-num className="chrome block font-display text-[30vw] leading-[0.95] tabular-nums md:text-[17vw]">
                      {fmt(s.from, s.dec, s.comma)}
                    </span>
                  </span>
                </span>
                <span className="split-mask mb-[3vw] md:mb-[2vw]">
                  <span data-in className="split-unit font-wide text-lg font-bold text-crimson md:text-3xl">{s.unit}</span>
                </span>
              </div>
              <p data-note className="max-w-sm text-sm leading-relaxed text-silver/70">{s.note}</p>
            </div>
          ))}

          <div data-gauge-wrap className="pointer-events-none absolute right-[6vw] top-[16vh] hidden w-[22vw] opacity-0 md:block">
            <svg viewBox="0 0 200 120" aria-hidden className="w-full overflow-visible">
              <path d="M20 110 A80 80 0 0 1 180 110" stroke="rgba(201,203,209,0.15)" strokeWidth="6" fill="none" />
              <path data-gauge d="M20 110 A80 80 0 0 1 180 110" pathLength={1} strokeDasharray="1" stroke="#e0102a" strokeWidth="6" fill="none" style={{ filter: 'drop-shadow(0 0 6px #e0102a)' }} />
              {Array.from({ length: 21 }, (_, i) => {
                const a = Math.PI - (i / 20) * Math.PI
                const r1 = 66
                const r2 = i % 5 === 0 ? 56 : 61
                return <line key={i} x1={100 + Math.cos(a) * r1} y1={110 - Math.sin(a) * r1} x2={100 + Math.cos(a) * r2} y2={110 - Math.sin(a) * r2} stroke="#c9cbd1" strokeOpacity="0.5" strokeWidth="1" />
              })}
              <text x="100" y="104" textAnchor="middle" fill="#7c7f88" fontFamily="JetBrains Mono" fontSize="8" letterSpacing="2">KM/H</text>
            </svg>
          </div>

          <div className="absolute bottom-[7vh] left-5 right-5 flex gap-2 md:left-10 md:right-24" aria-hidden>
            {SPECS.map((s, i) => (
              <div key={s.n} className="h-[2px] flex-1 bg-silver/15">
                <div data-seg={i} className="h-full origin-left scale-x-0 bg-crimson" />
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  )
}
