"use client";

import Image from "next/image";
import { ArrowLeft, ArrowRight } from "lucide-react";
import { useState } from "react";
import type { ProjectCard as Project } from "@/lib/types";
import { cn, mediaUrl, pad } from "@/lib/utils";

// Photography for one project, browsed with the arrows that sit inside the image area.
//
// The frame fills the card's existing image container, and every photograph is stacked in it at
// `fill`. Nothing here sets a width, height or aspect ratio, so the container keeps its own size
// and a change of photograph never resizes, reflows or moves the card. The photographs stay
// mounted and only the active one is shown, so the next one is already loaded when it is asked
// for and the fade between them is the same treatment the Creative Solutions hero uses.
//
// Each project renders its own ProjectPhoto, so each holds its own index: browsing one card
// never touches another. A project with a single photograph shows no controls at all.
export function ProjectPhoto({
  project,
  index,
  sizes,
  priority = false,
  className,
}: {
  project: Project;
  index?: string;
  sizes: string;
  priority?: boolean;
  className?: string;
}) {
  // The cover leads: it is the photograph the card has always shown, so the first frame matches
  // the previous design. Where `cover_image` is not among the listed photographs it is added in
  // front, which also covers a project whose only photograph is its cover.
  const photographs = (() => {
    const list = [...(project.images ?? [])];
    if (project.cover_image && !list.some((item) => item.url === project.cover_image)) {
      list.unshift({ id: `${project.slug || index}-cover`, url: project.cover_image, alt: project.title, is_company_photo: true });
    }
    return list;
  })();
  const count = photographs.length;
  const [active, setActive] = useState(0);
  const working = count > 0 ? ((active % count) + count) % count : 0;
  const current = photographs[working];

  const step = (direction: -1 | 1) => setActive((value) => (((value + direction) % count) + count) % count);

  const arrow = (direction: -1 | 1) => {
    const Icon = direction === -1 ? ArrowLeft : ArrowRight;
    return (
      <button
        type="button"
        aria-label={`${direction === -1 ? "Previous" : "Next"} photograph of ${project.title}`}
        onClick={() => step(direction)}
        className={cn(
          "absolute top-1/2 z-10 grid h-8 w-8 -translate-y-1/2 place-items-center border border-ink/10 bg-white/95 text-ink shadow-sm backdrop-blur transition-[background-color,border-color,color] duration-300 hover:border-navy hover:bg-navy hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue sm:h-9 sm:w-9",
          direction === -1 ? "left-2 sm:left-3" : "right-2 sm:right-3",
        )}
      >
        <Icon className="h-4 w-4" strokeWidth={1.75} aria-hidden />
      </button>
    );
  };

  return (
    <div className={cn("absolute inset-0", className)}>
      <p aria-live="polite" className="sr-only">
        {project.title} photograph {working + 1} of {count}
      </p>
      {current ? (
        photographs.map((photo, position) => (
          <div
            key={photo.id}
            aria-hidden={position !== working}
            data-active={position === working}
            // Only the visible photograph is interactive; the rest stay under it and inert.
            className={cn("absolute inset-0", position !== working && "pointer-events-none")}
            style={{ opacity: position === working ? 1 : 0, transition: "opacity 500ms var(--ease-out-expo)" }}
          >
            <Image
              src={mediaUrl(photo.url)}
              alt={position === working ? photo.alt || project.title : ""}
              fill
              priority={priority && position === 0}
              sizes={sizes}
              className="object-cover img-grade"
            />
          </div>
        ))
      ) : (
        // No photograph at all: the same empty ground the card always showed.
        <div aria-hidden className="absolute inset-0" />
      )}
      {count > 1 ? (
        <>
          {arrow(-1)}
          {arrow(1)}
          {/* Top corner: on the Projects rows the caption and title occupy the bottom strip, so the
              counter stays clear of them, and it is out of the arrows' way on every card. */}
          <span className="pointer-events-none absolute right-2 top-2 z-10 bg-midnight/70 px-1.5 py-0.5 text-[0.625rem] font-medium leading-4 tabular-nums text-white/90 backdrop-blur-sm sm:right-3 sm:top-3">
            {pad(working + 1)} / {pad(count)}
          </span>
        </>
      ) : null}
    </div>
  );
}
