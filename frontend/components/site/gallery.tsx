"use client";

import { ArrowLeft, ArrowRight, Maximize2, X } from "lucide-react";
import Image from "next/image";
import { useCallback, useEffect, useState } from "react";
import { Photo } from "@/components/site/photo";
import { mediaUrl, pad } from "@/lib/utils";

type Item = { id: string; url: string; alt: string; is_company_photo: boolean };

export function Gallery({ images, title }: { images: Item[]; title: string }) {
  const [open, setOpen] = useState<number | null>(null);
  const count = images.length;

  const step = useCallback(
    (delta: number) => {
      setOpen((value) => (value === null ? value : (value + delta + count) % count));
    },
    [count],
  );

  useEffect(() => {
    if (open === null) return;
    const root = document.documentElement;
    const previous = root.style.overflow;
    root.style.overflow = "hidden";
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpen(null);
      if (event.key === "ArrowRight") step(1);
      if (event.key === "ArrowLeft") step(-1);
    };
    window.addEventListener("keydown", onKey);
    return () => {
      root.style.overflow = previous;
      window.removeEventListener("keydown", onKey);
    };
  }, [open, step]);

  const current = open === null ? null : images[open];

  return (
    <>
      <ul className="mx-auto flex max-w-3xl flex-wrap justify-center gap-3 sm:gap-4">
        {images.map((image, index) => (
          <li key={image.id} className="relative w-[calc(50%-0.375rem)] aspect-[4/3] sm:w-[calc(33.333%-0.7rem)] sm:aspect-[5/4]">
            <button
              type="button"
              onClick={() => setOpen(index)}
              className="group absolute inset-0 overflow-hidden bg-mist text-left ring-1 ring-inset ring-ink/[0.07] transition-[box-shadow,transform] duration-500 ease-out-expo hover:-translate-y-0.5 hover:shadow-[0_20px_44px_-28px_rgba(15,26,35,0.5)]"
              aria-label={`Open photograph ${index + 1} of ${count}`}
            >
              <Photo
                src={image.url}
                alt={image.alt}
                company={image.is_company_photo}
                zoom
                sizes="(min-width: 640px) 220px, 45vw"
                className="absolute inset-0"
              />
              <span className="pointer-events-none absolute inset-0 bg-gradient-to-t from-navy/40 via-navy/0 to-transparent opacity-0 transition-opacity duration-500 group-hover:opacity-100" />
              <span className="eyebrow absolute left-2.5 top-2.5 bg-white/92 px-1.5 py-0.5 text-[0.6rem] tracking-[0.12em] text-ink backdrop-blur-sm sm:left-3 sm:top-3 sm:px-2 sm:py-1 sm:text-[0.625rem]">
                {pad(index + 1)} / {pad(count)}
              </span>
              <span className="absolute bottom-2.5 right-2.5 grid h-8 w-8 translate-y-1 place-items-center bg-white text-ink opacity-0 transition-[opacity,transform] duration-500 ease-out-expo group-hover:translate-y-0 group-hover:opacity-100 sm:bottom-3 sm:right-3 sm:h-9 sm:w-9">
                <Maximize2 className="h-3.5 w-3.5" strokeWidth={1.5} aria-hidden />
              </span>
            </button>
          </li>
        ))}
      </ul>

      {current && open !== null ? (
        <div role="dialog" aria-modal="true" aria-label={`${title}, photograph ${open + 1} of ${count}`} className="fixed inset-0 z-[70] flex animate-fade-in flex-col bg-midnight/95 text-white backdrop-blur-sm">
          <div className="shell flex h-16 shrink-0 items-center justify-between">
            <p className="eyebrow text-white/60">
              {title} · {pad(open + 1)} / {pad(count)}
            </p>
            <button type="button" onClick={() => setOpen(null)} className="-mr-2 grid h-11 w-11 place-items-center text-white/80 hover:text-white" aria-label="Close">
              <X className="h-6 w-6" strokeWidth={1.5} />
            </button>
          </div>
          <div className="relative flex-1" onClick={() => setOpen(null)}>
            <Image key={current.id} src={mediaUrl(current.url)} alt={current.alt} fill sizes="100vw" className="animate-fade-in object-contain p-4 sm:p-10" />
          </div>
          <div className="shell flex h-20 shrink-0 items-center justify-between gap-6">
            <p className="line-clamp-2 max-w-2xl text-sm text-white/60">{current.alt}</p>
            <div className="flex gap-2">
              <button type="button" onClick={() => step(-1)} className="grid h-12 w-12 place-items-center border border-white/20 transition-colors hover:border-white hover:bg-white hover:text-ink" aria-label="Previous photograph">
                <ArrowLeft className="h-5 w-5" strokeWidth={1.5} />
              </button>
              <button type="button" onClick={() => step(1)} className="grid h-12 w-12 place-items-center border border-white/20 transition-colors hover:border-white hover:bg-white hover:text-ink" aria-label="Next photograph">
                <ArrowRight className="h-5 w-5" strokeWidth={1.5} />
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </>
  );
}
