"use client";

import Image from "next/image";
import { Pause, Play } from "lucide-react";
import { useEffect, useState } from "react";
import { useReducedMotion } from "framer-motion";
import { cn, mediaUrl, pad } from "@/lib/utils";

export type Slide = { src: string; alt: string };

/** Rotation state shared by the hero photograph panel. */
function useSlideshow(count: number, interval: number) {
  const [active, setActive] = useState(0);
  const [hovered, setHovered] = useState(false);
  const [focused, setFocused] = useState(false);
  const [hidden, setHidden] = useState(false);
  const [manual, setManual] = useState(false);
  const reduce = useReducedMotion();
  const running = !reduce && !manual && !hovered && !focused && !hidden;

  useEffect(() => {
    if (!running || count < 2) return;
    const timer = window.setTimeout(() => setActive((value) => (value + 1) % count), interval);
    return () => window.clearTimeout(timer);
  }, [active, interval, running, count]);

  useEffect(() => {
    const onVisibility = () => setHidden(document.hidden);
    onVisibility();
    document.addEventListener("visibilitychange", onVisibility);
    return () => document.removeEventListener("visibilitychange", onVisibility);
  }, []);

  return {
    active,
    reduce,
    manual,
    select: (index: number) => {
      setActive((index + count) % count);
      setManual(true);
    },
    toggleManual: () => setManual((value) => !value),
    handlers: {
      onMouseEnter: () => setHovered(true),
      onMouseLeave: () => setHovered(false),
      onFocus: () => setFocused(true),
      onBlur: () => setFocused(false),
    },
  };
}

/** Counter, slide tabs and pause control for the hero photograph panel. */
function Controls({
  slides,
  active,
  reduce,
  manual,
  select,
  toggleManual,
}: {
  slides: Slide[];
  active: number;
  reduce: boolean | null;
  manual: boolean;
  select: (index: number) => void;
  toggleManual: () => void;
}) {
  return (
    <div className="flex items-center gap-3 border border-white/20 bg-midnight/55 px-3 py-2 backdrop-blur-md">
      <span className="eyebrow tabular-nums text-white/75">
        {pad(active + 1)} / {pad(slides.length)}
      </span>
      <span aria-hidden className="h-3 w-px bg-white/25" />
      <ul className="flex items-center gap-1.5" aria-label="Hero photographs">
        {slides.map((slide, index) => (
          <li key={slide.src}>
            <button
              type="button"
              onClick={() => select(index)}
              aria-label={`Show photograph ${index + 1} of ${slides.length}`}
              aria-current={index === active ? "true" : undefined}
              className={cn(
                "block h-1.5 transition-[width,background-color] duration-500 ease-out-expo",
                index === active ? "w-7 bg-bright" : "w-3 bg-white/35 hover:bg-white/70",
              )}
            />
          </li>
        ))}
      </ul>
      {reduce ? null : (
        <button
          type="button"
          onClick={toggleManual}
          aria-label={manual ? "Resume photograph rotation" : "Pause photograph rotation"}
          aria-pressed={manual}
          className="grid h-5 w-5 place-items-center text-white/70 transition-colors hover:text-white"
        >
          {manual ? <Play className="h-3 w-3" strokeWidth={2} aria-hidden /> : <Pause className="h-3 w-3" strokeWidth={2} aria-hidden />}
        </button>
      )}
    </div>
  );
}

/**
 * Hero photograph panel. Each photograph is held for `interval` milliseconds and then
 * cross-fades to the next. The image is shown whole and uncropped (`object-contain`) inside a
 * fixed 4:3 frame, so every part of the photograph stays visible instead of being cut off at
 * the edges. The rotation pauses on hover, on keyboard focus and while the tab is hidden, and
 * stops once the visitor chooses a photograph or pauses it. Reduced motion shows a static slide.
 */
export function HeroPhotoPanel({ slides, interval = 6000 }: { slides: Slide[]; interval?: number }) {
  const count = slides.length;
  const { active, reduce, manual, select, toggleManual, handlers } = useSlideshow(count, interval);

  if (count === 0) return <div aria-hidden className="aspect-[4/3] bg-deep bg-blueprint lg:min-h-[600px]" />;

  return (
    <div className="relative isolate aspect-[4/3] bg-midnight lg:min-h-[600px]" {...handlers}>
      {slides.map((slide, index) => (
        <div
          key={slide.src}
          aria-hidden={index !== active}
          className={cn("absolute inset-0 transition-opacity duration-1000 ease-out-expo", index === active ? "opacity-100" : "opacity-0")}
        >
          <Image
            src={mediaUrl(slide.src)}
            alt={slide.alt}
            fill
            priority={index === 0}
            sizes="(min-width: 1024px) 45vw, 100vw"
            className={cn("object-contain", reduce ? "img-grade" : index === active ? "img-grade animate-fade-in" : "img-grade")}
          />
        </div>
      ))}
      <span aria-hidden className="pointer-events-none absolute inset-0 ring-1 ring-inset ring-white/10" />
      <div className="absolute inset-x-0 bottom-0 flex p-4 sm:p-5">
        <Controls slides={slides} active={active} reduce={reduce} manual={manual} select={select} toggleManual={toggleManual} />
      </div>
      <p className="sr-only" aria-live="polite">
        Photograph {active + 1} of {count}. {slides[active]?.alt}
      </p>
    </div>
  );
}
