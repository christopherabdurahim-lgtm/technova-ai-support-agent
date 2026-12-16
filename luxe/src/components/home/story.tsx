"use client";
import Image from "next/image";
import { useEffect, useRef } from "react";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useI18n } from "../providers";
import { SplitText } from "../motion";

gsap.registerPlugin(ScrollTrigger);

const images = [
  { src: "/editorial/craft.jpg", pos: "center" },
  { src: "/editorial/composition.jpg", pos: "center" },
  { src: "/editorial/heritage.jpg", pos: "center" },
  { src: "/editorial/ingredients.jpg", pos: "center 40%" },
  { src: "/editorial/rose.jpg", pos: "center 30%" },
];

/**
 * Full-screen editorial chapter. On desktop the section pins and each chapter
 * cross-fades with a slow Ken Burns push; on mobile it falls back to a stacked layout.
 */
export function Story() {
  const { t } = useI18n();
  const root = useRef<HTMLElement>(null);
  const chapters = [
    [t.story.c1t, t.story.c1],
    [t.story.c2t, t.story.c2],
    [t.story.c3t, t.story.c3],
    [t.story.c4t, t.story.c4],
    [t.story.c5t, t.story.c5],
  ];

  useEffect(() => {
    const mm = gsap.matchMedia();
    mm.add("(min-width: 900px) and (prefers-reduced-motion: no-preference)", () => {
      const imgs = gsap.utils.toArray<HTMLElement>("[data-story-img]", root.current);
      const texts = gsap.utils.toArray<HTMLElement>("[data-story-text]", root.current);
      const dots = gsap.utils.toArray<HTMLElement>("[data-story-dot]", root.current);
      gsap.set(imgs.slice(1), { opacity: 0 });
      gsap.set(texts.slice(1), { opacity: 0, y: 60 });
      const tl = gsap.timeline({
        scrollTrigger: { trigger: "[data-story-pin]", start: "top top", end: `+=${chapters.length * 90}%`, pin: true, scrub: 1, anticipatePin: 1 },
      });
      imgs.forEach((img, i) => {
        tl.fromTo(img.querySelector("img"), { scale: 1.18 }, { scale: 1, ease: "none", duration: 1 }, i);
        if (i === 0) return;
        tl.to(imgs[i - 1], { opacity: 0, duration: 0.35 }, i - 0.2)
          .to(img, { opacity: 1, duration: 0.35 }, i - 0.2)
          .to(texts[i - 1], { opacity: 0, y: -60, duration: 0.3 }, i - 0.25)
          .to(texts[i], { opacity: 1, y: 0, duration: 0.35 }, i - 0.1)
          .to(dots[i], { scaleX: 1, duration: 0.2 }, i - 0.1);
      });
    });
    return () => mm.revert();
  }, [chapters.length]);

  return (
    <section ref={root} id="story" className="relative bg-ink">
      <div className="mx-auto max-w-[1600px] px-6 pt-32 pb-16 md:px-10 md:pt-44">
        <p className="eyebrow mb-6">{t.story.eyebrow}</p>
        <SplitText as="h2" text={t.story.title1} className="font-display block text-[clamp(2.8rem,8vw,8rem)] leading-[0.92]" />
        <SplitText as="h2" text={t.story.title2} delay={0.25} className="font-display text-gold-gradient block text-[clamp(2.8rem,8vw,8rem)] leading-[0.92] italic md:pl-[1.2em]" />
      </div>

      {/* Desktop pinned stage */}
      <div data-story-pin className="relative hidden h-[100svh] overflow-hidden min-[900px]:block">
        {images.map((im, i) => (
          <div key={im.src} data-story-img className="absolute inset-0">
            <Image src={im.src} alt="" fill sizes="100vw" className="object-cover brightness-[.55] saturate-[.85]" style={{ objectPosition: im.pos }} />
          </div>
        ))}
        <div className="absolute inset-0 bg-gradient-to-r from-ink via-ink/60 to-transparent" />
        <div className="absolute inset-0 bg-gradient-to-t from-ink via-transparent to-ink/50" />
        <div className="relative mx-auto flex h-full max-w-[1600px] items-center px-10">
          <div className="relative h-[46vh] w-full max-w-xl">
            {chapters.map(([title, body], i) => (
              <div key={title} data-story-text className="absolute inset-0 flex flex-col justify-center">
                <p className="font-display mb-4 text-7xl text-gold/30 tabular-nums">0{i + 1}</p>
                <h3 className="font-display mb-6 text-6xl">{title}</h3>
                <p className="max-w-md text-lg leading-relaxed text-ivory/75">{body}</p>
              </div>
            ))}
          </div>
        </div>
        <div className="absolute right-10 bottom-12 flex gap-2">
          {chapters.map((_, i) => (
            <span key={i} className="h-px w-10 overflow-hidden bg-ivory/20">
              <span data-story-dot className="block h-full origin-left bg-gold" style={{ transform: i === 0 ? "scaleX(1)" : "scaleX(0)" }} />
            </span>
          ))}
        </div>
      </div>

      {/* Mobile stacked */}
      <div className="space-y-16 px-6 pb-24 min-[900px]:hidden">
        {chapters.map(([title, body], i) => (
          <div key={title}>
            <div className="relative mb-6 aspect-[4/5] overflow-hidden">
              <Image src={images[i].src} alt="" fill sizes="100vw" className="object-cover brightness-75" style={{ objectPosition: images[i].pos }} />
              <p className="font-display absolute bottom-4 left-4 text-5xl text-gold/70">0{i + 1}</p>
            </div>
            <h3 className="font-display mb-3 text-4xl">{title}</h3>
            <p className="leading-relaxed text-ivory/70">{body}</p>
          </div>
        ))}
      </div>
      <p className="px-6 pb-10 text-right text-[10px] tracking-wider text-ivory/25 md:px-10">Editorial photography: Unsplash (Unsplash License)</p>
    </section>
  );
}
