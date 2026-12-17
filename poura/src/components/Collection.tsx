import { useLayoutEffect, useRef } from 'react'
import { View } from '@react-three/drei'
import { gsap, ScrollTrigger, SplitText } from '../lib/scroll'
import { setNavTheme } from '../lib/theme'
import { PRODUCTS, money, type Product } from '../data/products'
import { useCart } from '../store/cart'
import { ProductScene } from '../three/products/Products'
import { Magnetic } from './Magnetic'

type Input = { current: { rot: number; tilt: number; hover: number; drag: number } }

function RoastMeter({ value }: { value: number }) {
  return (
    <div className="flex items-center gap-1" aria-label={`Roast level ${Math.round(value * 5)} of 5`}>
      {Array.from({ length: 5 }, (_, i) => (
        <span key={i} className={`h-2.5 w-2.5 rounded-full border border-ink/40 ${i < Math.round(value * 5) ? 'bg-ink' : ''}`} />
      ))}
    </div>
  )
}

function Panel({ p, input }: { p: Product; input: Input }) {
  const add = useCart((s) => s.add)
  const show = useCart((s) => s.showDetail)
  const viewRef = useRef<HTMLDivElement>(null!)

  const onDown = (e: React.PointerEvent) => {
    const el = e.currentTarget as HTMLElement
    el.setPointerCapture(e.pointerId)
    let last = e.clientX
    const move = (ev: PointerEvent) => {
      input.current.drag += (ev.clientX - last) * 0.012
      last = ev.clientX
    }
    const up = () => {
      el.removeEventListener('pointermove', move)
      el.removeEventListener('pointerup', up)
      el.removeEventListener('pointercancel', up)
    }
    el.addEventListener('pointermove', move)
    el.addEventListener('pointerup', up)
    el.addEventListener('pointercancel', up)
  }

  return (
    <article className="cl-panel relative flex h-full w-[88vw] shrink-0 flex-col md:w-[74vw] md:flex-row md:items-center" aria-label={p.name}>
      <div
        className="cl-mask relative h-[52%] w-full overflow-hidden rounded-[2rem] md:h-[78%] md:w-[58%]"
        style={{ background: `radial-gradient(80% 70% at 50% 40%, ${p.tone} 0%, color-mix(in oklab, ${p.tone} 70%, #b98c6c) 100%)` }}
      >
        <div className="cl-giant font-giant pointer-events-none absolute left-1/2 top-[8%] -translate-x-1/2 whitespace-nowrap text-[30vw] text-ink/[0.07] md:text-[15vw]">
          {p.giant}
        </div>
        <span className="eyebrow absolute left-6 top-6 opacity-60">{p.index} / 04</span>
        <span className="eyebrow absolute bottom-6 left-6 opacity-50">Drag to turn</span>
        <div
          ref={viewRef}
          data-cursor="drag"
          onPointerDown={onDown}
          onPointerEnter={() => gsap.to(input.current, { hover: 1, duration: 0.6 })}
          onPointerLeave={() => gsap.to(input.current, { hover: 0, duration: 0.6 })}
          className="absolute inset-0 touch-pan-y"
        >
          <View className="pointer-events-none absolute inset-0">
            <ProductScene id={p.id} input={input} />
          </View>
        </div>
      </div>
      <div className="cl-copy relative mt-6 w-full md:mt-0 md:w-[42%] md:pl-[4vw]">
        <p className="cl-line eyebrow mb-3 text-rust">{p.unit}</p>
        <h3 className="cl-title font-headline text-[11vw] uppercase md:text-[4.4vw]">{p.name}</h3>
        <p className="cl-line font-serif-soft mt-3 text-lg italic opacity-80 md:text-xl">{p.tagline}</p>
        <div className="cl-line mt-5 hidden gap-6 md:flex">
          {p.notes.map((n) => (
            <div key={n.label} className="flex-1">
              <div className="eyebrow mb-2 text-[0.58rem] opacity-60">{n.label}</div>
              <div className="h-[3px] w-full overflow-hidden rounded bg-ink/10">
                <div className="cl-bar h-full origin-left bg-ink" data-v={n.value} />
              </div>
            </div>
          ))}
        </div>
        <div className="cl-line mt-5 flex items-center gap-4 text-sm opacity-80">
          <span className="eyebrow text-[0.58rem] opacity-70">Roast</span>
          <RoastMeter value={p.roast} />
        </div>
        <div className="cl-line mt-6 flex flex-wrap items-center gap-3 md:mt-8">
          <span className="font-headline mr-2 text-3xl md:text-4xl">{money(p.price)}</span>
          <Magnetic>
            <button onClick={() => add(p.id)} data-cursor="hover" className="pill bg-ink px-6 py-3.5 text-cream hover:bg-rust">
              Add to cart
            </button>
          </Magnetic>
          <button onClick={() => show(p.id)} data-cursor="hover" className="pill border border-ink/25 px-5 py-3.5 hover:bg-ink hover:text-cream">
            Details
          </button>
        </div>
      </div>
    </article>
  )
}

export function Collection() {
  const root = useRef<HTMLElement>(null!)
  const track = useRef<HTMLDivElement>(null!)
  const inputs = useRef(PRODUCTS.map(() => ({ current: { rot: 0, tilt: 0, hover: 0, drag: 0 } }))).current

  useLayoutEffect(() => {
    const ctx = gsap.context(() => {
      const q = gsap.utils.selector(root)
      const titleSplit = SplitText.create(q('.cl-heading'), { type: 'lines,chars', mask: 'lines', linesClass: 'split-line' })

      ScrollTrigger.create({
        trigger: root.current,
        start: 'top 60%',
        end: 'bottom 40%',
        onToggle: (s) => s.isActive && setNavTheme('dark'),
        onEnterBack: () => setNavTheme('dark'),
      })

      const distance = () => track.current.scrollWidth - window.innerWidth
      const horiz = gsap.to(track.current, {
        x: () => -distance(),
        ease: 'none',
        scrollTrigger: {
          trigger: q('.cl-pin')[0],
          start: 'top top',
          end: () => `+=${distance()}`,
          pin: true,
          scrub: 0.6,
          invalidateOnRefresh: true,
          onUpdate: () => {
            const cx = window.innerWidth / 2
            q('.cl-panel').forEach((el, i) => {
              const r = el.getBoundingClientRect()
              const off = (r.left + r.width * 0.3 - cx) / window.innerWidth
              inputs[i].current.rot = off * 2.2
              inputs[i].current.tilt = Math.abs(off)
            })
          },
        },
      })

      // intro heading
      gsap.from(titleSplit.chars, {
        yPercent: 110,
        rotate: 8,
        stagger: 0.025,
        duration: 1.2,
        ease: 'expo.out',
        scrollTrigger: { trigger: q('.cl-heading')[0], start: 'top 85%' },
      })

      // per panel: mask opens, copy rises, giant word drifts
      q('.cl-panel').forEach((panel) => {
        const pq = gsap.utils.selector(panel)
        const st = { trigger: panel, containerAnimation: horiz, start: 'left 85%', end: 'left 25%', scrub: true }
        gsap.fromTo(pq('.cl-mask'), { clipPath: 'inset(14% 18% 14% 18% round 2rem)' }, { clipPath: 'inset(0% 0% 0% 0% round 2rem)', ease: 'power2.out', scrollTrigger: st })
        gsap.fromTo(pq('.cl-title, .cl-line'), { y: 60, autoAlpha: 0 }, { y: 0, autoAlpha: 1, stagger: 0.06, ease: 'power3.out', scrollTrigger: { ...st, end: 'left 35%' } })
        gsap.fromTo(pq('.cl-bar'), { scaleX: 0 }, { scaleX: (_i: number, el: HTMLElement) => Number(el.dataset.v ?? 1), scrollTrigger: st })
        gsap.fromTo(pq('.cl-giant'), { xPercent: -30 }, { xPercent: -70, ease: 'none', scrollTrigger: { trigger: panel, containerAnimation: horiz, start: 'left right', end: 'right left', scrub: true } })
      })

      return () => titleSplit.revert()
    }, root)
    return () => ctx.revert()
  }, [inputs])

  return (
    <section ref={root} id="collection" className="relative bg-cream text-ink" aria-label="Product collection">
      <div className="px-[6vw] pb-10 pt-[18vh] md:pb-6">
        <p className="eyebrow mb-5 opacity-60">Section 04 · The collection</p>
        <h2 className="cl-heading font-headline text-[17vw] uppercase md:text-[11vw]">Find your cup</h2>
        <div className="mt-6 flex flex-col justify-between gap-6 md:flex-row md:items-end">
          <p className="font-serif-soft max-w-md text-xl italic opacity-80">Four ways into the same obsession. Order ahead for the bar, or take the beans home.</p>
          <p className="eyebrow opacity-60">Scroll sideways →</p>
        </div>
      </div>
      <div className="cl-pin relative h-[100svh] overflow-hidden">
        <div ref={track} className="flex h-full items-center gap-[6vw] pl-[6vw] pr-[12vw] pt-16 md:pt-0">
          {PRODUCTS.map((p, i) => (
            <Panel key={p.id} p={p} input={inputs[i]} />
          ))}
        </div>
      </div>
    </section>
  )
}
