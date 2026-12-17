import gsap from 'gsap'
import { useScene } from '../lib/useScene'
import { carbonDataURL } from '../lib/carbon'
import { Split } from './Split'

/** Panel widths in vw: timings derive from these, so they hold at any size. */
const W = [100, 92, 84, 100, 92, 96]
const LEFT = W.map((_, i) => W.slice(0, i).reduce((a, b) => a + b, 0))
const TOTAL = W.reduce((a, b) => a + b, 0)
const TRAVEL = TOTAL - 100
const T0 = 0.2 // track starts moving (after the title holds)
const T1 = 0.87 // track stops
/** Timeline time at which the track has shifted by `vw`. */
const at = (vw: number) => T0 + (T1 - T0) * Math.min(1, Math.max(0, vw / TRAVEL))

function Render({ name, alt, className = '' }: { name: string; alt: string; className?: string }) {
  return (
    <img
      src={`./renders/${name}.webp`}
      alt={alt}
      width={1600}
      height={1000}
      loading="lazy"
      decoding="async"
      data-img
      className={`h-full w-full object-cover ${className}`}
    />
  )
}

/**
 * SCENE 03 — DESIGN PHILOSOPHY
 * An editorial gallery that scrolls sideways: type rows drift against each
 * other, photographs open through masks and a crimson brush line is drawn
 * across the whole spread.
 */
export function DesignSection() {
  const ref = useScene(
    2,
    (tl, root) => {
      const q = gsap.utils.selector(root)
      // entrance: crimson iris, then the bone page wipes over it
      tl.fromTo(q('[data-iris]'), { clipPath: 'circle(0% at 50% 55%)' }, { clipPath: 'circle(75% at 50% 55%)', duration: 0.07, ease: 'power2.in' }, 0)
        .fromTo(q('[data-page]'), { clipPath: 'inset(100% 0% 0% 0%)' }, { clipPath: 'inset(0% 0% 0% 0%)', duration: 0.05, ease: 'power2.inOut' }, 0.05)
        .fromTo(q('[data-fury-row="0"]'), { x: '34vw' }, { x: '-24vw', duration: at(100) - 0.04, ease: 'none' }, 0.04)
        .fromTo(q('[data-fury-row="1"]'), { x: '-10vw', opacity: 0 }, { x: '8vw', opacity: 1, duration: 0.14, ease: 'power2.out' }, 0.08)
        .fromTo(q('[data-fury-row="2"]'), { x: '-40vw' }, { x: '26vw', duration: at(100) - 0.04, ease: 'none' }, 0.04)
        .fromTo(q('[data-fury-copy]'), { opacity: 0, y: 30 }, { opacity: 1, y: 0, duration: 0.05 }, 0.12)
        // the horizontal journey
        .to(q('[data-track]'), { x: `-${TRAVEL}vw`, duration: T1 - T0, ease: 'none' }, T0)
        .fromTo(q('[data-ribbon]'), { strokeDashoffset: 1 }, { strokeDashoffset: 0, duration: T1 - T0 + 0.02, ease: 'none' }, T0 - 0.02)

      // per-panel mask reveals, timed to when each panel crosses the frame
      q('[data-reveal]').forEach((el) => {
        const panel = Number((el as HTMLElement).dataset.reveal)
        const dir = (el as HTMLElement).dataset.dir ?? 'right'
        const start = at(LEFT[panel] - 100 + 10)
        const from = { right: 'inset(0% 0% 0% 100%)', up: 'inset(100% 0% 0% 0%)', down: 'inset(0% 0% 100% 0%)', center: 'inset(50% 50% 50% 50%)' }[dir]!
        tl.fromTo(el, { clipPath: from }, { clipPath: 'inset(0% 0% 0% 0%)', duration: 0.08, ease: 'power3.out' }, start)
        const img = el.querySelector('[data-img]')
        if (img) tl.fromTo(img, { scale: 1.35 }, { scale: 1, duration: 0.2, ease: 'power1.out' }, start)
      })
      // vertical drift for stacked photos, opposite directions
      q('[data-drift]').forEach((el) => {
        const d = Number((el as HTMLElement).dataset.drift)
        const panel = Number((el as HTMLElement).dataset.panel)
        tl.fromTo(el, { y: `${d * 22}vh` }, { y: `${-d * 22}vh`, duration: at(LEFT[panel] + W[panel]) - at(LEFT[panel] - 100), ease: 'none' }, at(LEFT[panel] - 100))
      })
      // text that slides against the track
      q('[data-counter]').forEach((el) => {
        const panel = Number((el as HTMLElement).dataset.counter)
        tl.fromTo(el, { x: '18vw' }, { x: '-18vw', duration: at(LEFT[panel] + W[panel]) - at(LEFT[panel] - 100), ease: 'none' }, at(LEFT[panel] - 100))
      })
      tl.fromTo(q('[data-quote] [data-unit]'), { yPercent: 110 }, { yPercent: 0, duration: 0.06, stagger: 0.004, ease: 'power3.out' }, at(LEFT[4] - 60))
      // exit: the page lifts away to reveal the road beneath
      tl.to(q('[data-page]'), { clipPath: 'inset(0% 0% 100% 0%)', duration: 0.1, ease: 'power3.inOut' }, 0.9)
        .to(q('[data-iris]'), { clipPath: 'inset(0% 0% 100% 0%)', duration: 0.1, ease: 'power3.inOut' }, 0.92)
    },
    [0.105, 0.9],
  )

  const carbon = { '--carbon': `url(${carbonDataURL()})` } as React.CSSProperties

  return (
    <section ref={ref} id="design" className="scene z-[3]" style={{ height: '600svh' }} aria-label="Design Philosophy">
      <div className="stage">
        <div data-iris className="absolute inset-0 bg-crimson" />
        <div data-page className="absolute inset-0 bg-bone text-noir">
          <div data-track className="absolute inset-y-0 left-0 flex will-change-transform" style={{ width: `${TOTAL}vw` }}>
            {/* crimson brush line drawn across the whole spread */}
            <svg className="pointer-events-none absolute inset-0 z-20 h-full w-full mix-blend-multiply" viewBox={`0 0 ${TOTAL * 10} 1000`} preserveAspectRatio="none" aria-hidden>
              <path
                data-ribbon
                pathLength={1}
                strokeDasharray="1"
                d="M-50 720 C 300 900, 700 260, 1100 420 S 1700 980, 2100 640 S 2500 120, 2900 300 S 3500 900, 3900 700 S 4300 180, 4700 360 S 5300 860, 5700 520"
                fill="none"
                stroke="#e0102a"
                strokeWidth="46"
                strokeLinecap="round"
                vectorEffect="non-scaling-stroke"
                style={{ strokeWidth: 'clamp(18px, 3.6vw, 56px)' }}
              />
            </svg>

            {/* 0 — FORM MEETS FURY */}
            <div className="relative flex h-full shrink-0 flex-col justify-center overflow-hidden" style={{ width: `${W[0]}vw` }}>
              <p className="mono-label absolute left-5 top-24 text-blood md:left-10 md:top-28">03 — Design philosophy</p>
              <div className="font-display uppercase leading-[0.8]">
                <div data-fury-row="0" className="whitespace-nowrap text-[30vw] md:text-[24vw]">FORM</div>
                <div data-fury-row="1" className="whitespace-nowrap pl-[18vw] font-serif text-[16vw] normal-case italic leading-[0.9] text-crimson md:text-[12vw]">meets</div>
                <div data-fury-row="2" className="whitespace-nowrap pl-[30vw] text-[30vw] md:text-[24vw]">FURY.</div>
              </div>
              <p data-fury-copy className="absolute right-5 top-28 max-w-[15rem] md:top-32 md:max-w-xs text-sm leading-relaxed text-noir/70 md:right-24">
                The Spectre was sculpted around a single idea: tension. Every line is pulled tight between the ground and the air.
              </p>
            </div>

            {/* 1 — large profile photograph */}
            <div className="relative flex h-full shrink-0 items-center" style={{ width: `${W[1]}vw` }}>
              <figure data-reveal="1" data-dir="right" className="relative h-[58vh] w-[84vw] overflow-hidden bg-noir md:h-[66vh]">
                <Render name="side" alt="The Spectre in profile, lit by a red strip light" />
                <figcaption className="mono-label absolute bottom-4 left-4 text-[10px] text-silver/80">Fig. 01 — Profile · 1,140 mm tall</figcaption>
              </figure>
              <div className="absolute left-0 top-[8vh] md:top-[10vh]">
                <p className="font-display text-[11vw] uppercase leading-none md:text-[7vw]">01 — Subtraction</p>
              </div>
              <p className="absolute bottom-[6vh] left-0 max-w-sm text-sm leading-relaxed text-noir/70">
                Nothing on the Spectre is decorative. If a surface does not cool, cut or press the car into the road, it was removed.
              </p>
            </div>

            {/* 2 — stacked details drifting against each other */}
            <div className="relative h-full shrink-0" style={{ width: `${W[2]}vw` }}>
              <div data-drift="1" data-panel="2" className="absolute left-[6vw] top-[14vh] w-[38vw] md:w-[30vw]">
                <figure data-reveal="2" data-dir="up" className="aspect-[4/5] overflow-hidden bg-noir">
                  <Render name="nose" alt="Close-up of the nose and its blade of white light" />
                </figure>
                <p className="mono-label mt-3 text-[10px] text-noir/60">Fig. 02 — Light blade, 1.6 mm</p>
              </div>
              <div data-drift="-1" data-panel="2" className="absolute left-[42vw] top-[30vh] w-[36vw] md:w-[28vw]">
                <figure data-reveal="2" data-dir="down" className="aspect-[4/5] overflow-hidden bg-noir">
                  <Render name="wheel" alt="Forged wheel and red ceramic brake calliper" />
                </figure>
                <p className="mono-label mt-3 text-[10px] text-noir/60">Fig. 03 — Forged 21″ / ceramic</p>
              </div>
              <p data-counter="2" className="absolute bottom-[4vh] left-[8vw] whitespace-nowrap font-display text-[16vw] uppercase leading-none text-noir/[0.07] md:text-[12vw]">
                02 — Tension
              </p>
            </div>

            {/* 3 — carbon */}
            <div className="relative h-full shrink-0 p-5 md:p-10" style={{ width: `${W[3]}vw` }}>
              <div data-reveal="3" data-dir="center" className="carbon-bg relative flex h-full w-full flex-col justify-between overflow-hidden p-6 text-silver md:p-12" style={carbon}>
                <div className="flex items-start justify-between">
                  <p className="mono-label text-crimson">Material study</p>
                  <p className="mono-label text-steel">2×2 twill · pre-preg</p>
                </div>
                <div className="relative z-10">
                  <h3 className="font-display text-[12vw] uppercase leading-[0.82] md:text-[10vw]">
                    <span className="chrome">Woven.</span>
                    <br />
                    <span className="outline-text [-webkit-text-stroke:1.5px_rgba(201,203,209,0.7)]">Not stamped.</span>
                  </h3>
                </div>
                <div className="grid max-w-2xl grid-cols-3 gap-4 border-t border-silver/15 pt-5">
                  {[
                    ['11 h', 'Autoclave cure'],
                    ['78 kg', 'Monocoque'],
                    ['1,700', 'Hand-laid plies'],
                  ].map(([a, b]) => (
                    <div key={b}>
                      <p className="font-display text-3xl text-silver md:text-5xl">{a}</p>
                      <p className="mono-label mt-1 text-[9px] text-steel">{b}</p>
                    </div>
                  ))}
                </div>
                <div className="absolute right-[-8vw] top-1/2 h-[64vh] w-[64vh] -translate-y-1/2 overflow-hidden rounded-full opacity-90 md:right-[4vw]">
                  <Render name="wing" alt="Carbon rear wing in red light" className="scale-125" />
                </div>
              </div>
            </div>

            {/* 4 — philosophy */}
            <div className="relative flex h-full shrink-0 flex-col justify-center px-[6vw]" style={{ width: `${W[4]}vw` }}>
              <p className="mono-label mb-8 text-blood">03 — Light</p>
              <blockquote data-quote className="max-w-[70vw] font-serif text-[9vw] italic leading-[0.98] md:text-[5.6vw]">
                <Split text="We didn't design a car." by="words" />
                <br />
                <span className="text-crimson">
                  <Split text="We designed the moment before you see it." by="words" />
                </span>
              </blockquote>
              <div className="mt-12 grid max-w-3xl grid-cols-1 gap-6 sm:grid-cols-3">
                {[
                  ['01', 'Subtraction', 'Remove until it resists.'],
                  ['02', 'Tension', 'Pull every line toward the road.'],
                  ['03', 'Light', 'Let shadow do the styling.'],
                ].map(([n, t, d]) => (
                  <div key={n} className="border-t border-noir/20 pt-4">
                    <p className="mono-label text-[10px] text-crimson">{n}</p>
                    <p className="mt-1 font-display text-2xl uppercase">{t}</p>
                    <p className="mt-1 text-sm text-noir/60">{d}</p>
                  </div>
                ))}
              </div>
            </div>

            {/* 5 — rear, full bleed */}
            <div className="relative h-full shrink-0" style={{ width: `${W[5]}vw` }}>
              <figure data-reveal="5" data-dir="right" className="absolute inset-y-[10vh] left-0 right-[6vw] overflow-hidden bg-noir">
                <Render name="rear" alt="The Spectre from behind, its full-width red light bar glowing" />
                <figcaption className="absolute bottom-6 left-6 max-w-md">
                  <p className="font-display text-[10vw] uppercase leading-[0.85] text-silver md:text-[6vw]">
                    Seen once.
                    <br />
                    <span className="chrome-red">Remembered.</span>
                  </p>
                </figcaption>
              </figure>
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}
