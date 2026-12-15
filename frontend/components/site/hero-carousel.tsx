"use client";

import Image from "next/image";
import { Pause, Play } from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";
import { useReducedMotion } from "framer-motion";
import { cn, mediaUrl, pad } from "@/lib/utils";

/**
 * Background photograph carousel for page heroes. Each slide is held for `interval`
 * milliseconds before the next one cross-fades in. The rotation pauses on hover, on
 * keyboard focus inside the hero, and when the tab is hidden; it stops for good once the
 * visitor takes manual control. Visitors who prefer reduced motion get a static first slide.
 */
export function HeroCarousel({ images, alt, interval = 6500 }: { images: string[]; alt: string; interval?: number }) {
  const count = images.length;
  const [active, setActive] = useState(0);
  const [hovered, setHovered] = useState(false);
  const [focused, setFocused] = useState(false);
  const [hidden, setHidden] = useState(false);
  const [manual, setManual] = useState(false);
  const reduce = useReducedMotion();
  const running = !reduce && !manual && !hovered && !focused && !hidden;

  const select = useCallback(
    (index: number) => {
      setActive((index + count) % count);
      setManual(true);
    },
    [count],
  );

  useEffect(() => {
    if (!running) return;
    const timer = window.setTimeout(() => setActive((value) => (value + 1) % count), interval);
    return () => window.clearTimeout(timer);
  }, [active, interval, running, count, manual]);

  useEffect(() => {
    const onVisibility = () => setHidden(document.hidden);
    onVisibility();
    document.addEventListener("visibilitychange", onVisibility);
    return () => document.removeEventListener("visibilitychange", onVisibility);
  }, []);

  if (count === 0) return null;

  return (
    <div
      className="absolute inset-0 -z-10 bg-navy"
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      onFocus={() => setFocused(true)}
      onBlur={() => setFocused(false)}
    >
      {images.map((src, index) => (
        <div key={src} aria-hidden={index !== active} className={cn("absolute inset-0 transition-opacity duration-1000 ease-out-expo", index === active ? "opacity-100" : "opacity-0")}>
          <Image
            src={mediaUrl(src)}
            alt={index === 0 ? alt : ""}
            fill
            priority={index === 0}
            sizes="100vw"
            className={cn("object-cover", reduce ? "img-grade" : index === active ? "img-grade animate-ken" : "img-grade animate-ken animate-paused")}
          />
        </div>
      ))}

      <div className="absolute inset-x-0 bottom-0 flex items-end justify-end px-5 pb-4 sm:px-8 lg:pb-5">
        <div className="flex items-center gap-3 border border-white/20 bg-midnight/45 px-3 py-2 backdrop-blur-md">
          <span className="eyebrow tabular-nums text-white/70">
            {pad(active + 1)} / {pad(count)}
          </span>
          <span aria-hidden className="h-3 w-px bg-white/20" />
          <ul className="flex items-center gap-1.5" aria-label="Hero photographs">
            {images.map((src, index) => (
              <li key={src}>
                <button
                  type="button"
                  onClick={() => select(index)}
                  aria-label={`Show photograph ${index + 1} of ${count}`}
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
              onClick={() => setManual((value) => !value)}
              aria-label={manual ? "Resume photograph rotation" : "Pause photograph rotation"}
              aria-pressed={manual}
              className="grid h-5 w-5 place-items-center text-white/65 transition-colors hover:text-white"
            >
              {manual ? <Play className="h-3 w-3" strokeWidth={2} aria-hidden /> : <Pause className="h-3 w-3" strokeWidth={2} aria-hidden />}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
