import gsap from 'gsap'
import { useScene } from '../lib/useScene'
import { carbonDataURL } from '../lib/carbon'
import { Split } from './Split'
import { Logo } from './Logo'

/**
 * SCENE 05 — THE INTERIOR
 * A layered 2.5D cockpit. Each layer sits at a different depth, so scaling
 * them at different rates reads as a camera dollying through the cabin and
 * finally diving into the central display.
 */
export function InteriorScene() {
  const ref = useScene(
    4,
    (tl, root) => {
      const q = gsap.utils.selector(root)
      // entrance: an iris opens onto the cabin
      tl.fromTo(q('[data-cabin]'), { clipPath: 'circle(0% at 50% 50%)' }, { clipPath: 'circle(80% at 50% 50%)', duration: 0.1, ease: 'power2.in' }, 0)
        .fromTo(q('[data-layer="world"]'), { scale: 1.4 }, { scale: 1, duration: 0.32 }, 0)
        .fromTo(q('[data-layer="frame"]'), { scale: 2.1 }, { scale: 1, duration: 0.32, ease: 'power2.out' }, 0)
        .fromTo(q('[data-layer="dash"]'), { scale: 1.6, yPercent: 30 }, { scale: 1, yPercent: 0, duration: 0.32, ease: 'power2.out' }, 0)
        .fromTo(q('[data-layer="yoke"]'), { scale: 2.4, yPercent: 60 }, { scale: 1, yPercent: 0, duration: 0.34, ease: 'power2.out' }, 0)
        // ambient LEDs trace the cabin
        .fromTo(q('[data-led]'), { strokeDashoffset: 1 }, { strokeDashoffset: 0, duration: 0.2, stagger: 0.03 }, 0.14)
        .fromTo(q('[data-ui]'), { opacity: 0 }, { opacity: 1, duration: 0.05, stagger: 0.02 }, 0.24)
        .fromTo(q('[data-power]'), { strokeDashoffset: 1 }, { strokeDashoffset: 0.12, duration: 0.25 }, 0.3)
        .fromTo(q('[data-batt]'), { scaleX: 0 }, { scaleX: 0.86, duration: 0.25 }, 0.3)
        // HUD projection on the glass
        .fromTo(q('[data-hud-l1] [data-unit]'), { yPercent: 110, opacity: 0 }, { yPercent: 0, opacity: 1, duration: 0.08, stagger: 0.006 }, 0.3)
        .fromTo(q('[data-hud-l2] [data-unit]'), { yPercent: 110, opacity: 0 }, { yPercent: 0, opacity: 1, duration: 0.08, stagger: 0.006 }, 0.42)
        .fromTo(q('[data-hud-marks]'), { opacity: 0, scaleX: 0.6 }, { opacity: 1, scaleX: 1, duration: 0.08 }, 0.36)
        .fromTo(q('[data-sub]'), { opacity: 0, y: 20 }, { opacity: 1, y: 0, duration: 0.06 }, 0.5)
        // dolly forward: near layers rush past faster than far ones
        .to(q('[data-hud]'), { opacity: 0, y: -60, duration: 0.08 }, 0.64)
        .to(q('[data-sub]'), { opacity: 0, duration: 0.05 }, 0.64)
        .to(q('[data-layer="yoke"]'), { scale: 2.6, yPercent: 70, duration: 0.2, ease: 'power2.in' }, 0.64)
        .to(q('[data-layer="frame"]'), { scale: 2.8, duration: 0.24, ease: 'power2.in' }, 0.64)
        .to(q('[data-layer="dash"]'), { scale: 4.6, duration: 0.24, ease: 'power2.in' }, 0.64)
        .to(q('[data-layer="world"]'), { scale: 1.3, opacity: 0.4, duration: 0.24 }, 0.64)
        .fromTo(q('[data-boot]'), { opacity: 0 }, { opacity: 1, duration: 0.06 }, 0.72)
        .fromTo(q('[data-boot] [data-letters] path'), { strokeDashoffset: 1 }, { strokeDashoffset: 0, duration: 0.1, stagger: 0.015 }, 0.74)
        // exit: the display switches off like a CRT and reveals the studio
        .to(q('[data-cabin]'), { clipPath: 'inset(49.8% 0% 49.8% 0%)', duration: 0.05, ease: 'power3.in' }, 0.9)
        .to(q('[data-cabin]'), { clipPath: 'inset(49.8% 50% 49.8% 50%)', duration: 0.04, ease: 'power3.in' }, 0.955)
    },
    [0.1, 0.9],
  )

  const carbon = carbonDataURL()

  return (
    <section ref={ref} id="interior" className="scene z-[5]" style={{ height: '520svh' }} aria-label="The Interior">
      <div className="stage">
        <div data-cabin className="absolute inset-0 overflow-hidden bg-noir">
          {/* world beyond the glass */}
          <div data-layer="world" className="absolute inset-0 origin-[50%_40%]">
            <div className="absolute inset-0 bg-[radial-gradient(ellipse_70%_35%_at_50%_44%,rgba(224,16,42,0.55),rgba(125,5,18,0.18)_45%,#050505_75%)]" />
            <div className="absolute inset-x-0 bottom-[30%] top-[44%] overflow-hidden [perspective:420px]">
              <div
                className="absolute -left-full bottom-0 h-[260%] w-[300%] origin-bottom motion-safe:animate-[road_0.5s_linear_infinite]"
                style={{
                  transform: 'rotateX(78deg)',
                  backgroundImage:
                    'linear-gradient(90deg, transparent 49.6%, rgba(255,255,255,0.75) 49.6%, rgba(255,255,255,0.75) 50.4%, transparent 50.4%), repeating-linear-gradient(0deg, rgba(224,16,42,0.55) 0 2px, transparent 2px 60px), repeating-linear-gradient(90deg, rgba(224,16,42,0.25) 0 1px, transparent 1px 80px)',
                  backgroundSize: '100% 120px, 100% 100%, 100% 100%',
                  maskImage: 'linear-gradient(to top, #000 30%, transparent)',
                }}
              />
            </div>
            <div className="absolute left-0 right-0 top-[44%] h-px bg-ember/70 shadow-[0_0_30px_6px_rgba(224,16,42,0.45)]" />
          </div>

          {/* windshield frame and pillars */}
          <svg data-layer="frame" className="absolute inset-0 h-full w-full origin-[50%_45%]" viewBox="0 0 1600 900" preserveAspectRatio="xMidYMid slice" aria-hidden>
            <defs>
              <pattern id="cf" width="64" height="64" patternUnits="userSpaceOnUse">
                <image href={carbon} width="64" height="64" />
              </pattern>
              <linearGradient id="glass-edge" x1="0" x2="1">
                <stop offset="0" stopColor="#e0102a" stopOpacity="0" />
                <stop offset="0.5" stopColor="#e0102a" />
                <stop offset="1" stopColor="#e0102a" stopOpacity="0" />
              </linearGradient>
            </defs>
            <path fillRule="evenodd" fill="url(#cf)" d="M-400-300H2000V1200H-400Z M180 700 C 240 430, 400 190, 560 128 Q 800 70 1040 128 C 1200 190, 1360 430, 1420 700 Z" />
            <path fillRule="evenodd" fill="#050505" fillOpacity="0.55" d="M-400-300H2000V1200H-400Z M180 700 C 240 430, 400 190, 560 128 Q 800 70 1040 128 C 1200 190, 1360 430, 1420 700 Z" />
            <path data-led pathLength={1} strokeDasharray="1" d="M180 700 C 240 430, 400 190, 560 128 Q 800 70 1040 128 C 1200 190, 1360 430, 1420 700" fill="none" stroke="url(#glass-edge)" strokeWidth="2" />
            {/* HUD tape on the glass */}
            <g data-hud-marks stroke="#c9cbd1" strokeOpacity="0.45" style={{ transformOrigin: '800px 200px' }}>
              {Array.from({ length: 25 }, (_, i) => (
                <line key={i} x1={560 + i * 20} x2={560 + i * 20} y1={190} y2={i % 4 === 0 ? 204 : 198} />
              ))}
              <path d="M800 180 l-6 -8 h12 z" fill="#e0102a" stroke="none" />
            </g>
          </svg>

          {/* windshield headline projection */}
          <div data-hud className="pointer-events-none absolute inset-x-0 top-[26%] text-center [filter:drop-shadow(0_0_18px_rgba(224,16,42,0.55))]">
            <h2 className="font-display uppercase leading-[0.88]">
              <span data-hud-l1 className="block text-[13vw] md:text-[8.2vw]">
                <Split text="THE FUTURE" unitClassName="chrome" />
              </span>
              <span data-hud-l2 className="block text-[13vw] md:text-[8.2vw]">
                <Split text="IS WITHIN." unitClassName="chrome-red" />
              </span>
            </h2>
          </div>

          {/* dashboard */}
          <div data-layer="dash" className="absolute inset-0 origin-[50%_70%]">
            <svg className="absolute inset-0 h-full w-full" viewBox="0 0 1600 900" preserveAspectRatio="xMidYMid slice" aria-hidden>
              <defs>
                <linearGradient id="dashfill" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0" stopColor="#141417" />
                  <stop offset="0.35" stopColor="#09090b" />
                  <stop offset="1" stopColor="#030303" />
                </linearGradient>
              </defs>
              <path fill="url(#dashfill)" d="M-400 1200 V640 C 0 600, 380 560, 600 585 Q 800 540 1000 585 C 1220 560, 1600 600, 2000 640 V1200 Z" />
              <path data-led pathLength={1} strokeDasharray="1" d="M-400 644 C 0 604, 380 564, 600 589 Q 800 544 1000 589 C 1220 564, 1600 604, 2000 644" fill="none" stroke="#ff1a30" strokeWidth="2.5" style={{ filter: 'drop-shadow(0 0 8px #e0102a)' }} />
              <path data-led pathLength={1} strokeDasharray="1" d="M300 760 Q 800 700 1300 760" fill="none" stroke="#e0102a" strokeOpacity="0.6" strokeWidth="1" />
              {/* vents */}
              {[200, 1400].map((cx) => (
                <g key={cx} data-ui>
                  <circle cx={cx} cy={720} r={58} fill="#070708" stroke="#c9cbd1" strokeOpacity="0.25" />
                  {Array.from({ length: 6 }, (_, i) => (
                    <line key={i} x1={cx - 44} x2={cx + 44} y1={692 + i * 11} y2={692 + i * 11} stroke="#c9cbd1" strokeOpacity="0.18" />
                  ))}
                  <circle cx={cx} cy={720} r={58} fill="none" stroke="#e0102a" strokeOpacity="0.8" strokeWidth="1.5" strokeDasharray="12 8" />
                </g>
              ))}
            </svg>

            {/* curved central display */}
            <div data-ui className="absolute left-1/2 top-[66%] w-[min(60vw,640px)] -translate-x-1/2 -translate-y-1/2 [perspective:800px]">
              <div className="relative aspect-[3.4/1] overflow-hidden rounded-[18px] border border-silver/15 bg-[linear-gradient(180deg,#0d0d10,#050506)] shadow-[0_0_60px_rgba(224,16,42,0.25)] [transform:rotateX(14deg)]">
                <div className="absolute inset-0 flex items-center justify-between px-[4%]">
                  <svg viewBox="0 0 100 100" className="h-[80%]" aria-hidden>
                    <circle cx="50" cy="50" r="40" stroke="rgba(201,203,209,0.12)" strokeWidth="6" fill="none" />
                    <circle data-power cx="50" cy="50" r="40" stroke="#e0102a" strokeWidth="6" fill="none" pathLength={1} strokeDasharray="1" transform="rotate(130 50 50)" />
                    <text x="50" y="54" textAnchor="middle" fill="#c9cbd1" fontFamily="JetBrains Mono" fontSize="11">PWR</text>
                  </svg>
                  <div className="text-center">
                    <p className="font-display text-[7vw] leading-none text-silver md:text-[4.4vw]">
                      000<span className="ml-1 font-mono text-[10px] text-steel">KM/H</span>
                    </p>
                    <p className="mono-label mt-1 text-[9px] text-crimson">Track · D</p>
                  </div>
                  <div className="w-[22%] space-y-2">
                    <p className="mono-label text-[8px] text-steel">Cell</p>
                    <div className="h-1 bg-silver/10">
                      <div data-batt className="h-full origin-left bg-silver" />
                    </div>
                    <p className="mono-label text-[8px] text-steel">Aero · Low drag</p>
                    <div className="flex gap-1">
                      {[1, 1, 1, 0.3, 0.3].map((o, i) => (
                        <span key={i} className="h-1 flex-1 bg-crimson" style={{ opacity: o }} />
                      ))}
                    </div>
                  </div>
                </div>
                {/* boot screen revealed as we dive into the display */}
                <div data-boot className="absolute inset-0 grid place-items-center bg-[radial-gradient(circle,#1a0206,#050505_70%)] text-silver opacity-0">
                  <Logo className="w-[28%]" strokeWidth={2.4} />
                </div>
              </div>
            </div>
            {/* side screens */}
            <div data-ui className="absolute left-[9%] top-[60%] hidden w-[14vw] -rotate-6 border-l border-crimson/70 bg-ink/80 px-3 py-2 md:block">
              <p className="mono-label text-[8px] text-steel">Tyre temp</p>
              <p className="font-display text-xl text-silver">92 / 94 °C</p>
            </div>
            <div data-ui className="absolute right-[9%] top-[60%] hidden w-[14vw] rotate-6 border-r border-crimson/70 bg-ink/80 px-3 py-2 text-right md:block">
              <p className="mono-label text-[8px] text-steel">G-load</p>
              <p className="font-display text-xl text-silver">1.84 G</p>
            </div>
          </div>

          {/* yoke */}
          <svg data-layer="yoke" className="absolute inset-0 h-full w-full origin-[50%_100%]" viewBox="0 0 1600 900" preserveAspectRatio="xMidYMax slice" aria-hidden>
            <path d="M520 905 V820 Q520 742 600 742 H1000 Q1080 742 1080 820 V905 H960 V848 Q960 812 924 812 H676 Q640 812 640 848 V905 Z" fill="#0b0b0d" stroke="#c9cbd1" strokeOpacity="0.18" />
            <path data-led pathLength={1} strokeDasharray="1" d="M532 905 V822 Q532 754 602 754 H998 Q1068 754 1068 822 V905" fill="none" stroke="#e0102a" strokeWidth="1.5" strokeDashoffset="1" />
            <path d="M532 905 V822 Q532 754 602 754 H998 Q1068 754 1068 822 V905" fill="none" stroke="#e0102a" strokeOpacity="0.7" strokeWidth="1" strokeDasharray="4 6" />
            <rect x="730" y="760" width="140" height="46" rx="10" fill="#050505" stroke="#c9cbd1" strokeOpacity="0.25" />
            <text x="800" y="790" textAnchor="middle" fill="#e0102a" fontFamily="Syncopate" fontWeight="700" fontSize="14" letterSpacing="6">NOIR</text>
            <rect x="500" y="800" width="14" height="60" rx="3" fill="#e0102a" />
            <rect x="1086" y="800" width="14" height="60" rx="3" fill="#e0102a" />
          </svg>

          <p data-sub className="absolute bottom-[6vh] left-5 max-w-xs text-sm leading-relaxed text-silver/70 md:left-10">
            Hand-stitched Alcantara, a single curved display and nothing you do not need at 380 km/h.
          </p>
        </div>
      </div>
    </section>
  )
}
