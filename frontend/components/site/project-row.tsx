"use client";

import { ArrowLeft, ArrowRight, ArrowUpRight, Image as ImageIcon } from "lucide-react";
import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { Photo } from "@/components/site/photo";
import { Plate } from "@/components/site/plate";
import type { ProjectCard as Project } from "@/lib/types";
import { cn, pad } from "@/lib/utils";

function EdgeSpacer() {
  return <div aria-hidden className="w-5 shrink-0 sm:w-8 lg:w-12 xl:w-16" />;
}

export function ProjectRow({
  title,
  index,
  projects,
  href,
}: {
  title: string;
  index: string;
  projects: Project[];
  href?: string;
}) {
  const scroller = useRef<HTMLDivElement>(null);
  const [canPrev, setCanPrev] = useState(false);
  const [canNext, setCanNext] = useState(false);

  const update = useCallback(() => {
    const node = scroller.current;
    if (!node) return;
    const max = Math.max(0, node.scrollWidth - node.clientWidth);
    setCanPrev(node.scrollLeft > 4);
    setCanNext(max - node.scrollLeft > 4);
  }, []);

  useEffect(() => {
    const node = scroller.current;
    if (!node) return;
    node.scrollLeft = 0;
    update();
    const onScroll = () => update();
    node.addEventListener("scroll", onScroll, { passive: true });
    const observer = new ResizeObserver(() => {
      update();
    });
    observer.observe(node);
    const frame = requestAnimationFrame(() => {
      node.scrollLeft = 0;
      update();
    });
    return () => {
      cancelAnimationFrame(frame);
      node.removeEventListener("scroll", onScroll);
      observer.disconnect();
    };
  }, [update, projects.length]);

  const scrollByPage = (direction: -1 | 1) => {
    const node = scroller.current;
    if (!node) return;
    const card = node.querySelector<HTMLElement>("[data-project-card]");
    const styles = getComputedStyle(node);
    const gap = Number.parseFloat(styles.columnGap || styles.gap || "20") || 20;
    const cardWidth = card?.getBoundingClientRect().width ?? Math.round(node.clientWidth * 0.4);
    const page = Math.max(1, Math.floor((node.clientWidth - 48) / (cardWidth + gap)));
    const amount = page * (cardWidth + gap);
    const max = Math.max(0, node.scrollWidth - node.clientWidth);
    const next = Math.min(max, Math.max(0, node.scrollLeft + direction * amount));
    node.scrollTo({ left: next, behavior: "smooth" });
  };

  if (projects.length === 0) return null;

  return (
    <section className="group/row relative">
      <div className="shell flex items-end justify-between gap-6">
        <div className="min-w-0">
          <p className="eyebrow flex items-center gap-3 text-muted">
            <span className="text-blue">{index}</span>
            <span>
              {pad(projects.length)} {projects.length === 1 ? "project" : "projects"}
            </span>
          </p>
          <div className="mt-3 flex flex-wrap items-baseline gap-x-5 gap-y-2">
            <h2 className="text-title font-medium tracking-tight">{title}</h2>
            {href ? (
              <Link href={href} className="group/link inline-flex items-center gap-2 text-sm font-medium text-ink/55 transition-colors hover:text-ink">
                View business
                <ArrowRight className="h-3.5 w-3.5 transition-transform duration-500 ease-out-expo group-hover/link:translate-x-0.5" strokeWidth={1.75} aria-hidden />
              </Link>
            ) : null}
          </div>
        </div>
        <div className={cn("hidden shrink-0 items-center gap-2 sm:flex", !canPrev && !canNext && "invisible")}>
          <button
            type="button"
            aria-label={`Scroll ${title} projects left`}
            disabled={!canPrev}
            onClick={() => scrollByPage(-1)}
            className={cn(
              "grid h-10 w-10 place-items-center border border-ink/15 bg-white text-ink transition-[colors,opacity] duration-300",
              canPrev ? "hover:border-navy hover:bg-navy hover:text-white" : "cursor-default opacity-30",
            )}
          >
            <ArrowLeft className="h-4 w-4" strokeWidth={1.75} aria-hidden />
          </button>
          <button
            type="button"
            aria-label={`Scroll ${title} projects right`}
            disabled={!canNext}
            onClick={() => scrollByPage(1)}
            className={cn(
              "grid h-10 w-10 place-items-center border border-ink/15 bg-white text-ink transition-[colors,opacity] duration-300",
              canNext ? "hover:border-navy hover:bg-navy hover:text-white" : "cursor-default opacity-30",
            )}
          >
            <ArrowRight className="h-4 w-4" strokeWidth={1.75} aria-hidden />
          </button>
        </div>
      </div>

      <div className="relative mt-6">
        <div
          ref={scroller}
          className="no-scrollbar flex gap-4 overflow-x-auto overscroll-x-contain scroll-smooth pb-1 sm:gap-5"
          style={{ scrollbarWidth: "none" }}
        >
          <EdgeSpacer />
          {projects.map((project, projectIndex) => (
            <ProjectBrowseCard key={project.slug} project={project} index={pad(projectIndex + 1)} priority={projectIndex < 2} />
          ))}
          <EdgeSpacer />
        </div>

        <button
          type="button"
          aria-label={`Previous ${title} projects`}
          disabled={!canPrev}
          onClick={() => scrollByPage(-1)}
          className={cn(
            "absolute top-[22%] left-3 z-10 hidden h-11 w-11 -translate-y-1/2 place-items-center border border-ink/10 bg-white/95 text-ink shadow-sm backdrop-blur transition-[opacity,colors] duration-300 lg:grid",
            canPrev ? "opacity-100 hover:border-navy hover:bg-navy hover:text-white" : "pointer-events-none opacity-0",
          )}
        >
          <ArrowLeft className="h-4 w-4" strokeWidth={1.75} aria-hidden />
        </button>
        <button
          type="button"
          aria-label={`Next ${title} projects`}
          disabled={!canNext}
          onClick={() => scrollByPage(1)}
          className={cn(
            "absolute top-[22%] right-3 z-10 hidden h-11 w-11 -translate-y-1/2 place-items-center border border-ink/10 bg-white/95 text-ink shadow-sm backdrop-blur transition-[opacity,colors] duration-300 lg:grid",
            canNext ? "opacity-100 hover:border-navy hover:bg-navy hover:text-white" : "pointer-events-none opacity-0",
          )}
        >
          <ArrowRight className="h-4 w-4" strokeWidth={1.75} aria-hidden />
        </button>

        <div
          aria-hidden
          className={cn(
            "pointer-events-none absolute inset-y-0 left-0 w-8 bg-gradient-to-r from-foam to-transparent transition-opacity duration-300 sm:w-12",
            canPrev ? "opacity-100" : "opacity-0",
          )}
        />
        <div
          aria-hidden
          className={cn(
            "pointer-events-none absolute inset-y-0 right-0 w-8 bg-gradient-to-l from-foam to-transparent transition-opacity duration-300 sm:w-12",
            canNext ? "opacity-100" : "opacity-0",
          )}
        />
      </div>
    </section>
  );
}

function ProjectBrowseCard({ project, index, priority }: { project: Project; index: string; priority?: boolean }) {
  return (
    <article data-project-card className="w-[min(78vw,17.5rem)] shrink-0 sm:w-[19rem] lg:w-[21rem]">
      <Link href={`/projects/${project.slug}`} className="group block">
        <div className="relative aspect-[16/10] overflow-hidden bg-mist">
          <Photo
            src={project.cover_image}
            alt={project.title}
            zoom
            priority={priority}
            sizes="(min-width: 1024px) 336px, (min-width: 640px) 304px, 78vw"
            className="absolute inset-0"
            fallback={<Plate icon={ImageIcon} label={project.division?.name} title={project.title} index={index} className="absolute inset-0" />}
          />
          <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-navy/70 via-navy/10 to-transparent opacity-80 transition-opacity duration-500 group-hover:opacity-95" />
          <div className="pointer-events-none absolute inset-0 ring-1 ring-inset ring-ink/[0.07]" />
          <div className="absolute inset-x-0 bottom-0 flex items-end justify-between gap-3 p-4">
            <div className="min-w-0">
              <p className="eyebrow text-white/55">
                <span className="text-bright">{index}</span>
                {project.client_name ? <span className="ml-3 truncate">{project.client_name}</span> : null}
              </p>
              <h3 className="mt-2 text-[1.15rem] font-medium leading-snug tracking-tight text-white sm:text-[1.25rem]">{project.title}</h3>
            </div>
            <span className="grid h-10 w-10 shrink-0 translate-y-1 place-items-center bg-white text-ink opacity-0 transition-[opacity,transform] duration-500 ease-out-expo group-hover:translate-y-0 group-hover:opacity-100">
              <ArrowUpRight className="h-4 w-4" strokeWidth={1.5} aria-hidden />
            </span>
          </div>
        </div>
        <p className="mt-3 line-clamp-2 text-sm leading-6 text-muted transition-colors duration-300 group-hover:text-ink/70">{project.summary}</p>
      </Link>
    </article>
  );
}
