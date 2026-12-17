import { useLayoutEffect, useRef, useState } from 'react'
import { Canvas } from '@react-three/fiber'
import * as THREE from 'three'
import { gsap, ScrollTrigger, SplitText, anchors, scrollToTarget, scrollToY } from '../lib/scroll'
import { story } from '../lib/story'
import { setNavTheme } from '../lib/theme'
import { StoryScene } from '../three/StoryScene'
import { SipCards } from './SipCards'
import { Magnetic } from './Magnetic'
import { useUI } from '../store/ui'

const CHAPTERS = [
  { id: 'grind', label: 'Grind', at: 0 },
  { id: 'pour', label: 'Pour', at: 0.42 },
  { id: 'sip', label: 'Sip', at: 0.86 },
]

/** Light shafts through a window, like the reference's studio wall. */
function LightShafts({ tone = 'light' }: { tone?: 'light' | 'warm' }) {
  const c = tone === 'light' ? 'rgba(255,255,255,0.55)' : 'rgba(255,214,170,0.16)'
  return (
    <div
      aria-hidden
      className="pointer-events-none absolute inset-0"
      style={{
        background: `linear-gradient(115deg, transparent 8%, ${c} 14%, transparent 24%, transparent 30%, ${c} 36%, transparent 44%), radial-gradient(120% 80% at 20% 10%, ${c}, transparent 60%)`,
        mixBlendMode: tone === 'light' ? 'soft-light' : 'screen',
      }}
    />
  )
}

function SectionText({
  num,
  title,
  body,
  cta,
  onCta,
  titleClass = '',
  dark,
  extra,
}: {
  num: string
  title: React.ReactNode
  body: string
  cta: string
  onCta: () => void
  titleClass?: string
  dark?: boolean
  extra?: React.ReactNode
}) {
  return (
    <div className={`st-text absolute left-[6vw] top-[15vh] max-w-[34rem] md:top-1/2 md:-translate-y-1/2 ${dark ? 'text-ink' : 'text-cream'}`}>
      <p className="st-eyebrow eyebrow mb-4 opacity-80 md:mb-6">
        Section {num}
      </p>
      <h2 className={`st-title font-headline uppercase ${titleClass}`}>{title}</h2>
      {extra}
      <p className="st-body mt-5 max-w-[22rem] text-[0.95rem] leading-relaxed opacity-85 md:mt-7 md:text-base">{body}</p>
      <div className="st-cta mt-6 md:mt-9">
        <Magnetic>
          <button
            onClick={onCta}
            data-cursor="hover"
            className={`pill px-6 py-3.5 ${dark ? 'bg-ink text-cream hover:bg-rust' : 'bg-ink text-cream hover:bg-cream hover:text-ink'}`}
          >
            {cta}
            <svg width="14" height="14" viewBox="0 0 14 14" fill="none" aria-hidden>
              <path d="M1 7h12M8 2l5 5-5 5" stroke="currentColor" strokeWidth="1.5" />
            </svg>
          </button>
        </Magnetic>
      </div>
    </div>
  )
}

export function Story() {
  const root = useRef<HTMLElement>(null!)
  const stage = useRef<HTMLDivElement>(null!)
  const [chapter, setChapter] = useState(0)
  const [active, setActive] = useState(true)
  const [hint, setHint] = useState(true)
  const ready = useUI((s) => s.ready)
  const openGuide = useUI((s) => s.setGuide)
  const progressBar = useRef<HTMLDivElement>(null!)

  useLayoutEffect(() => {
    const ctx = gsap.context(() => {
      const q = gsap.utils.selector(stage)
      const splits: SplitText[] = []
      const split = (sel: string, type: 'chars' | 'lines' | 'words') => {
        const els = q(sel)
        const s = SplitText.create(els, { type: type === 'chars' ? 'lines,chars' : type === 'words' ? 'lines,words' : 'lines', mask: 'lines', linesClass: 'split-line' })
        splits.push(s)
        return type === 'chars' ? s.chars : type === 'words' ? s.words : s.lines
      }

      // --- text splits per section
      const grindTitle = split('.sec-grind .st-title', 'chars')
      const grindSub = split('.sec-grind .st-sub', 'words')
      const grindBody = split('.sec-grind .st-body', 'lines')
      const pourTitle = split('.sec-pour .st-title', 'chars')
      const pourBody = split('.sec-pour .st-body', 'lines')
      const sipTitle = split('.sec-sip .st-title', 'chars')
      const sipBody = split('.sec-sip .st-body', 'lines')

      gsap.set([pourTitle, sipTitle], { yPercent: 110, rotate: 6 })
      gsap.set([pourBody, sipBody], { yPercent: 110 })
      gsap.set(q('.sec-pour .st-eyebrow, .sec-pour .st-cta, .sec-sip .st-eyebrow, .sec-sip .st-cta'), { autoAlpha: 0, y: 20 })

      // --- intro (plays once the loader lifts; not scroll-driven)
      gsap.set(grindTitle, { yPercent: 115, rotate: 8 })
      gsap.set([grindSub, grindBody], { yPercent: 110 })
      gsap.set(q('.sec-grind .st-eyebrow, .sec-grind .st-cta, .grind-arrows, .scroll-hint'), { autoAlpha: 0, y: 16 })
      gsap.set(q('.giant-grind'), { xPercent: 12, autoAlpha: 0 })
      const intro = gsap.timeline({ paused: true, defaults: { ease: 'expo.out' } })
      intro
        .to(grindTitle, { yPercent: 0, rotate: 0, duration: 1.4, stagger: 0.035 }, 0.1)
        .to(grindSub, { yPercent: 0, duration: 1.1, stagger: 0.03 }, 0.5)
        .to(grindBody, { yPercent: 0, duration: 1.1, stagger: 0.08 }, 0.65)
        .to(q('.sec-grind .st-eyebrow, .sec-grind .st-cta, .grind-arrows, .scroll-hint'), { autoAlpha: 1, y: 0, duration: 1, stagger: 0.08 }, 0.6)
        .to(q('.giant-grind'), { xPercent: 0, autoAlpha: 1, duration: 2.2 }, 0)
        .fromTo(story, { dolly: 0.35, orbit: 0.35 }, { dolly: 0, orbit: 0, duration: 2.6, ease: 'power3.out' }, 0)
      ;(stage.current as unknown as { __intro: gsap.core.Timeline }).__intro = intro

      // --- master timeline, scrubbed by scroll
      const tl = gsap.timeline({ defaults: { ease: 'none' } })
      const back = (s: string) => q(`.back-${s}`)
      const front = (s: string) => q(`.front-${s}`)

      gsap.set([back('pour'), front('pour')], { yPercent: 100 })
      gsap.set([back('sip'), front('sip')], { yPercent: 100 })
      gsap.set(q('.wave'), { yPercent: 145 })

      // GRIND (0 → 2): grinder works, dial turns, camera eases in and orbits
      tl.addLabel('grind', 0)
        .to(story, { knob: 1, duration: 2 }, 0)
        .to(story, { grindFlow: 1, duration: 0.8, ease: 'power1.in' }, 0.5)
        .to(story, { dolly: 0.55, orbit: -0.32, duration: 1.6, ease: 'sine.inOut' }, 0)
        .to(story, { dolly: 0, orbit: 0, duration: 0.6, ease: 'sine.inOut' }, 1.6)
        .to(q('.giant-grind'), { xPercent: -28, duration: 3.2 }, 0)
        .to(q('.sec-grind .st-inner'), { y: '-6vh', duration: 2 }, 0)
        .to(q('.grind-arrows'), { autoAlpha: 0, duration: 0.3 }, 0.2)

      // GRIND → POUR (2 → 3.2): the pour section scrolls up under the falling beans
        .to(story, { crane: 1, duration: 1.2, ease: 'power2.inOut' }, 2)
        .to([back('grind'), front('grind')], { yPercent: -100, duration: 1.2, ease: 'power2.inOut' }, 2)
        .to([back('pour'), front('pour')], { yPercent: 0, duration: 1.2, ease: 'power2.inOut' }, 2)
        .to(story, { hopperFeed: 0, duration: 0.6 }, 2)
        .fromTo(q('.giant-pour'), { xPercent: 30 }, { xPercent: -30, duration: 4.4 }, 2)

      // POUR (3.2 → 6)
        .addLabel('pour', 3.2)
        .to(pourTitle, { yPercent: 0, rotate: 0, duration: 0.6, stagger: 0.05, ease: 'expo.out' }, 3.0)
        .to(pourBody, { yPercent: 0, duration: 0.5, stagger: 0.06, ease: 'expo.out' }, 3.2)
        .to(q('.sec-pour .st-eyebrow, .sec-pour .st-cta'), { autoAlpha: 1, y: 0, duration: 0.4, stagger: 0.1 }, 3.1)
        .to(story, { kettleIn: 1, duration: 0.8, ease: 'power3.out' }, 2.9)
        .to(story, { grindFlow: 0, duration: 0.6 }, 3.3)
        .to(story, { kettleTilt: 1, duration: 0.5, ease: 'power2.inOut' }, 3.7)
        .to(story, { stream: 1, duration: 0.25 }, 4.05)
        .to(story, { bloom: 1, duration: 0.7, ease: 'power1.out' }, 4.1)
        .to(story, { pourSteam: 1, duration: 0.8 }, 4.2)
        .to(story, { fill: 1, duration: 1.6, ease: 'power1.inOut' }, 4.5)
        .to(story, { dolly: 0.45, orbit: 0.38, duration: 2, ease: 'sine.inOut' }, 3.9)
        .to(story, { stream: 0, duration: 0.2 }, 5.75)
        .to(story, { kettleTilt: 0.15, duration: 0.4 }, 5.8)

      // POUR → SIP (6 → 7.2): an amber wave of coffee washes the scene away
        .to(story, { dolly: 0, orbit: 0, duration: 0.6 }, 5.95)
        .to(story, { crane: 2, duration: 1.2, ease: 'power2.inOut' }, 6.1)
        .to(back('pour'), { yPercent: -35, duration: 1.2, ease: 'power2.inOut' }, 6.1)
        .to(front('pour'), { yPercent: -100, duration: 1.2, ease: 'power2.inOut' }, 6.1)
        .to([back('sip'), front('sip')], { yPercent: 0, duration: 1.2, ease: 'power2.inOut' }, 6.1)
        .to(q('.wave'), { yPercent: -100, duration: 1.2, ease: 'power2.inOut' }, 6.1)
        .to(story, { pourSteam: 0, duration: 0.6 }, 6.2)
        .to(story, { mugIn: 1, duration: 1, ease: 'power3.out' }, 6.6)
        .fromTo(q('.giant-sip'), { xPercent: 25 }, { xPercent: -22, duration: 2.8 }, 6.4)

      // SIP (7.2 → 9.2)
        .addLabel('sip', 7.3)
        .to(sipTitle, { yPercent: 0, rotate: 0, duration: 0.6, stagger: 0.06, ease: 'expo.out' }, 7.0)
        .to(sipBody, { yPercent: 0, duration: 0.5, stagger: 0.06, ease: 'expo.out' }, 7.2)
        .to(q('.sec-sip .st-eyebrow, .sec-sip .st-cta'), { autoAlpha: 1, y: 0, duration: 0.4, stagger: 0.1 }, 7.1)
        .to(story, { sipSteam: 1, duration: 0.8 }, 7.1)
        .to(story, { mugSpin: 0.9, duration: 2.2, ease: 'sine.inOut' }, 7)
        .to(story, { dolly: 0.3, duration: 1.6, ease: 'sine.inOut' }, 7.4)
        .fromTo(
          q('.sip-card'),
          { autoAlpha: 0, z: -600, rotateY: (i: number) => [-70, 60, 75][i % 3], rotateX: 25, xPercent: (i: number) => [-60, 40, 80][i % 3], yPercent: 60 },
          { autoAlpha: 1, z: 0, rotateY: (i: number) => [-12, 10, 14][i % 3], rotateX: 4, xPercent: 0, yPercent: 0, duration: 0.9, stagger: 0.18, ease: 'power3.out' },
          7.45,
        )
        .to({}, { duration: 0.6 }, 9.2)

      const total = tl.duration()
      const st = ScrollTrigger.create({
        trigger: root.current,
        start: 'top top',
        end: () => `+=${window.innerHeight * 8.5}`,
        pin: stage.current,
        scrub: true,
        animation: tl,
        invalidateOnRefresh: true,
        onUpdate: (self) => {
          story.progress = self.progress
          const p = self.progress
          progressBar.current.style.transform = `scaleX(${p})`
          setNavTheme(p > 0.245 ? 'light' : 'dark')
          setChapter(p < 0.3 ? 0 : p < 0.7 ? 1 : 2)
          setHint(p < 0.02)
        },
      })
      const at = (label: string) => () => st.start + (st.end - st.start) * (tl.labels[label] / total)
      anchors.grind = at('grind')
      anchors.pour = at('pour')
      anchors.sip = () => st.start + (st.end - st.start) * (8.4 / total)
      anchors.storyEnd = () => st.end
      setNavTheme('dark')
      // pause the story renderer while it is off screen
      ScrollTrigger.create({
        trigger: root.current,
        start: 'top bottom',
        end: () => `bottom+=${window.innerHeight} top`,
        onToggle: (self) => setActive(self.isActive),
      })

      return () => splits.forEach((s) => s.revert())
    }, root)
    return () => ctx.revert()
  }, [])

  useLayoutEffect(() => {
    if (!ready) return
    const intro = (stage.current as unknown as { __intro?: gsap.core.Timeline }).__intro
    intro?.play()
  }, [ready])

  const go = (i: number) => {
    const c = CHAPTERS[Math.max(0, Math.min(2, i))]
    scrollToTarget(c.id)
  }

  return (
    <section ref={root} id="story" aria-label="Grind, pour, sip" className="relative">
      <div ref={stage} className="relative h-[100svh] w-full overflow-hidden">
        {/* ───────── back layers (behind the 3D) ───────── */}
        <div className="back-grind absolute inset-0 bg-cream">
          <LightShafts />
          <div className="giant-grind font-giant pointer-events-none absolute bottom-[-4vh] left-[38vw] whitespace-nowrap text-[30vw] text-[#3b2117] md:bottom-[-6vh] md:text-[21vw]">
            Moulu
          </div>
        </div>
        <div className="back-pour absolute inset-0 bg-rust">
          <div className="absolute inset-0 bg-[radial-gradient(90%_70%_at_75%_30%,#a8664a_0%,transparent_60%)]" />
          <LightShafts tone="warm" />
          <div className="giant-pour font-giant pointer-events-none absolute bottom-[8vh] left-[8vw] whitespace-nowrap text-[32vw] text-[#4d2416]/80 md:bottom-[2vh] md:text-[22vw]">
            Infusé
          </div>
          <div className="absolute inset-x-0 bottom-0 h-[16vh] bg-gradient-to-t from-[#7a3f29] to-transparent" />
        </div>
        <div className="back-sip absolute inset-0 bg-[#9c5c40]">
          <div className="absolute inset-0 bg-[radial-gradient(70%_60%_at_60%_35%,#b8785a_0%,transparent_70%)]" />
          <LightShafts tone="warm" />
          <div className="giant-sip font-giant pointer-events-none absolute left-[6vw] top-[40vh] whitespace-nowrap text-[28vw] text-[#d9a07e]/30 md:top-[30vh] md:text-[19vw]">
            Savourez
          </div>
          {/* tabletop */}
          <div className="absolute inset-x-0 bottom-0 h-[36vh] bg-gradient-to-b from-[#b77a55] to-[#a56a48] md:h-[34vh]">
            <div className="absolute inset-x-0 top-0 h-px bg-[#d29a74]/60" />
          </div>
        </div>

        {/* ───────── 3D (rendered by the fixed canvas into this rect) ───────── */}
        {/* Own canvas inside the pinned stage, so it layers between the backgrounds and the text/wave/cards */}
        <div className="pointer-events-none absolute inset-0 z-10">
          <Canvas
            frameloop={active ? 'always' : 'demand'}
            dpr={[1, 1.75]}
            gl={{ antialias: true, alpha: true, powerPreference: 'high-performance' }}
            onCreated={({ gl }) => {
              gl.toneMapping = THREE.ACESFilmicToneMapping
              gl.toneMappingExposure = 1.05
              gl.setClearColor(0x000000, 0)
            }}
          >
            <StoryScene />
          </Canvas>
        </div>

        {/* ───────── front layers (above the 3D) ───────── */}
        <div className="wave pointer-events-none absolute inset-x-0 top-0 z-20 h-[70vh]" aria-hidden>
          <svg viewBox="0 0 1440 600" preserveAspectRatio="none" className="h-full w-full">
            <defs>
              <linearGradient id="amber" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0" stopColor="#d48a45" stopOpacity="0.55" />
                <stop offset="0.5" stopColor="#a5541f" stopOpacity="0.82" />
                <stop offset="0.72" stopColor="#7a3818" stopOpacity="1" />
                <stop offset="1" stopColor="#9c5c40" stopOpacity="1" />
              </linearGradient>
              <linearGradient id="gloss" x1="0" y1="0" x2="1" y2="0">
                <stop offset="0" stopColor="#fff" stopOpacity="0" />
                <stop offset="0.3" stopColor="#ffe9cf" stopOpacity="0.9" />
                <stop offset="0.7" stopColor="#ffe9cf" stopOpacity="0.5" />
                <stop offset="1" stopColor="#fff" stopOpacity="0" />
              </linearGradient>
            </defs>
            <path className="wave-a" d="M0 170 C 260 40, 520 40, 760 150 S 1220 300, 1440 120 L1440 600 L0 600 Z" fill="url(#amber)" />
            <path d="M0 230 C 300 110, 560 120, 800 210 S 1240 330, 1440 200 L1440 600 L0 600 Z" fill="#7d3a1a" opacity="0.55" />
            <path d="M0 170 C 260 40, 520 40, 760 150 S 1220 300, 1440 120" fill="none" stroke="url(#gloss)" strokeWidth="5" />
            <path d="M80 200 C 300 110, 480 110, 680 170" fill="none" stroke="#fff3e4" strokeOpacity="0.35" strokeWidth="14" strokeLinecap="round" />
          </svg>
        </div>

        <div className="front-grind sec-grind absolute inset-0 z-30">
          <div className="st-text absolute left-[6vw] top-[13vh] max-w-[40rem] text-ink md:top-1/2 md:-translate-y-1/2">
            <div className="st-inner">
            <p className="st-eyebrow eyebrow mb-4 opacity-70 md:mb-6">Section 01 · Grind</p>
            <h1 className="st-title font-headline text-[13.5vw] uppercase md:text-[7.4vw]">
              The art
              <br />
              of coffee
            </h1>
            <p className="st-sub font-serif-soft mt-4 max-w-[26rem] text-xl italic leading-snug md:mt-6 md:text-[1.7rem]">
              Every great moment begins with a single bean.
            </p>
            <p className="st-body mt-4 hidden max-w-[22rem] text-[0.95rem] leading-relaxed opacity-75 md:block">
              Small-lot beans, roasted in Lisbon on Tuesdays and ground to order, seconds before they meet the water.
            </p>
            <div className="st-cta mt-6 md:mt-8">
              <Magnetic>
                <button onClick={() => go(1)} data-cursor="hover" className="pill bg-ink px-6 py-3.5 text-cream hover:bg-rust">
                  Begin the ritual
                  <svg width="14" height="14" viewBox="0 0 14 14" fill="none" aria-hidden>
                    <path d="M7 1v12M2 8l5 5 5-5" stroke="currentColor" strokeWidth="1.5" />
                  </svg>
                </button>
              </Magnetic>
            </div>
            </div>
          </div>
          <div className="grind-arrows pointer-events-none absolute inset-x-[2.5vw] top-1/2 hidden -translate-y-1/2 justify-between md:flex">
            <button aria-label="Previous chapter" onClick={() => go(chapter - 1)} data-cursor="hover" className="pointer-events-auto grid h-11 w-11 place-items-center rounded-full border border-ink/15 bg-paper/60 text-ink backdrop-blur transition hover:bg-ink hover:text-cream">
              <svg width="14" height="14" viewBox="0 0 14 14" fill="none"><path d="M9 2L4 7l5 5" stroke="currentColor" strokeWidth="1.5" /></svg>
            </button>
            <button aria-label="Next chapter" onClick={() => go(chapter + 1)} data-cursor="hover" className="pointer-events-auto grid h-11 w-11 place-items-center rounded-full border border-ink/15 bg-paper/60 text-ink backdrop-blur transition hover:bg-ink hover:text-cream">
              <svg width="14" height="14" viewBox="0 0 14 14" fill="none"><path d="M5 2l5 5-5 5" stroke="currentColor" strokeWidth="1.5" /></svg>
            </button>
          </div>
        </div>

        <div className="front-pour sec-pour absolute inset-0 z-30">
          <SectionText
            num="02"
            title="Pour"
            titleClass="text-[24vw] md:text-[10vw]"
            body="Water at 94°C, poured in slow spirals. Thirty seconds to bloom, three minutes to pull every note forward."
            cta="Brew guide"
            onCta={() => openGuide(true)}
          />
        </div>

        <div className="front-sip sec-sip absolute inset-0 z-30">
          <SectionText
            num="03"
            title="Sip"
            titleClass="text-[24vw] md:text-[10vw]"
            body="The moment it was all for. Warm stoneware, a quiet room, and a cup that tastes exactly like where it came from."
            cta="Find your cup"
            onCta={() => scrollToTarget('#collection')}
          />
          <SipCards />
        </div>

        {/* chapter rail */}
        <div className="absolute bottom-6 left-[6vw] z-40 flex items-center gap-5 md:bottom-8">
          <span className={`overflow-hidden transition-all duration-700 ${hint ? 'max-w-48 opacity-100' : 'max-w-0 opacity-0'}`}>
          <span className="scroll-hint flex items-center gap-3 whitespace-nowrap pr-2 text-ink">
            <span className="relative block h-8 w-px overflow-hidden bg-current/20">
              <span className="absolute inset-x-0 top-0 h-1/2 animate-[drip_1.8s_ease-in-out_infinite] bg-current" />
            </span>
            <span className="eyebrow text-[0.6rem]">Scroll to brew</span>
          </span>
          </span>
          {CHAPTERS.map((c, i) => (
            <button
              key={c.id}
              onClick={() => go(i)}
              data-cursor="hover"
              aria-label={`Go to ${c.label}`}
              className={`group flex items-center gap-2 transition-colors duration-500 ${chapter === 0 ? 'text-ink' : 'text-cream'}`}
            >
              <span className={`block h-1.5 rounded-full bg-current transition-all duration-700 ${chapter === i ? 'w-7 opacity-100' : 'w-1.5 opacity-40'}`} />
              <span className={`eyebrow hidden transition-opacity duration-500 md:inline ${chapter === i ? 'opacity-90' : 'opacity-0 group-hover:opacity-60'}`}>{c.label}</span>
            </button>
          ))}
        </div>
        <div className="absolute inset-x-0 bottom-0 z-40 h-[2px] bg-transparent">
          <div ref={progressBar} className="h-full origin-left scale-x-0 bg-amber" />
        </div>
      </div>
      <button className="sr-only" onClick={() => scrollToY(0)}>Back to top</button>
    </section>
  )
}
