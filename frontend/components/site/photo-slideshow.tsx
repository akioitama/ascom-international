"use client";

import Image from "next/image";
import { useEffect, useState } from "react";
import { useReducedMotion } from "framer-motion";
import { cn, mediaUrl, pad } from "@/lib/utils";

export type Slide = { src: string; alt: string };

export function PhotoSlideshow({ slides, interval = 6000 }: { slides: Slide[]; interval?: number }) {
  const count = slides.length;
  const [active, setActive] = useState(0);
  const [hovered, setHovered] = useState(false);
  const [focused, setFocused] = useState(false);
  const [paused, setPaused] = useState(false);
  const [hidden, setHidden] = useState(false);
  const reduce = useReducedMotion();
  const running = !reduce && !paused && !hovered && !focused && hidden === false;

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
  if (count === 0) return null;

  return (
    <div
      className="absolute inset-0 z-0 flex items-center justify-center bg-navy"
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      onFocus={() => setFocused(true)}
      onBlur={() => setFocused(false)}
    >
      {/* The collages are about 2.94 to 1 (3497 x 1190), wider than the hero band, so they are
          shown whole (`object-contain`) on the navy ground rather than cropped: nothing is
          scaled up, so no part of a collage is cut off and no photo panel is magnified.
          `object-top` pins each collage to the top of the band, so it sits directly under the
          header instead of floating in the middle of it. */}
      {slides.map((slide, index) => (
        <div
          key={slide.src}
          aria-hidden={index !== active}
          data-active={index === active}
          className="absolute inset-0"
          style={{
            opacity: index === active ? 1 : 0,
            transition: reduce ? "none" : "opacity 900ms var(--ease-out-expo)",
          }}
        >
          <Image
            src={mediaUrl(slide.src)}
            alt={slide.alt}
            fill
            priority={index === 0}
            sizes="100vw"
            className="object-contain object-top img-grade"
          />
        </div>
      ))}
      <p className="sr-only" aria-live="polite">
        Photograph {active + 1} of {count}. {slides[active]?.alt}
      </p>
      <div className="absolute inset-x-0 bottom-4 z-10 flex justify-end px-5 sm:px-8 lg:px-12 xl:px-16">
        <div className="flex items-center gap-3 border border-white/25 bg-midnight/70 px-3 py-2 backdrop-blur-md">
          <span className="eyebrow tabular-nums text-white">
            {pad(active + 1)} / {pad(count)}
          </span>
          <ul className="flex items-center gap-1.5" aria-label="Photographs">
            {slides.map((slide, index) => (
              <li key={slide.src}>
                <button
                  type="button"
                  onClick={() => {
                    setActive(index);
                    setPaused(true);
                  }}
                  aria-label={`Show photograph ${index + 1} of ${count}`}
                  aria-current={index === active ? "true" : undefined}
                  className={cn(
                    "block h-1.5 transition-[width,background-color] duration-500",
                    index === active ? "w-7 bg-bright" : "w-3 bg-white/35 hover:bg-white/70",
                  )}
                />
              </li>
            ))}
          </ul>
        </div>
      </div>
    </div>
  );
}
