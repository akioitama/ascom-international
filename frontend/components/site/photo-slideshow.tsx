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
      className="absolute inset-0 -z-10 bg-navy"
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      onFocus={() => setFocused(true)}
      onBlur={() => setFocused(false)}
    >
      {slides.map((slide, index) => (
        <div
          key={slide.src}
          aria-hidden={index !== active}
          className="absolute inset-0"
          style={{
            opacity: index === active ? 1 : 0,
            transition: reduce ? "none" : "opacity 900ms var(--ease-out-expo)",
          }}
        >
          <Image src={mediaUrl(slide.src)} alt="" aria-hidden fill sizes="100vw" className="scale-110 object-cover opacity-45 blur-2xl" />
          <div className="absolute inset-0 bg-navy/45" />
          <Image src={mediaUrl(slide.src)} alt={slide.alt} fill priority={index === 0} sizes="100vw" className="object-contain" />
        </div>
      ))}
      <div className="absolute inset-x-0 bottom-4 flex justify-end px-5 sm:px-8">
        <div className="flex items-center gap-3 border border-white/20 bg-midnight/55 px-3 py-2 backdrop-blur-md">
          <span className="eyebrow tabular-nums text-white/75">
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
