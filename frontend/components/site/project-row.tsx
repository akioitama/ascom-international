"use client";

import { ArrowRight } from "lucide-react";
import Link from "next/link";
import { ProjectPhoto } from "@/components/site/project-photo";
import type { ProjectCard as Project } from "@/lib/types";
import { cn, pad } from "@/lib/utils";

// A projects row: a heading for the business, then its projects laid out four to a row on
// desktop, two on tablet and one on mobile. Further projects wrap onto further rows; nothing
// scrolls sideways. Each card carries its own photograph arrows.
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
      </div>

      <div className="relative mt-6">
        {/* Four to a row on desktop, two on tablet, one on mobile, wrapping onto further rows
            rather than scrolling sideways. The cards are fluid within their column, so each shows
            the card at the size its column gives it. */}
        <div className="shell grid grid-cols-1 gap-x-4 gap-y-8 pb-1 sm:grid-cols-2 sm:gap-x-5 lg:grid-cols-4 lg:gap-y-10">
          {projects.map((project, projectIndex) => (
            <ProjectBrowseCard key={project.slug} project={project} index={pad(projectIndex + 1)} priority={projectIndex < 2} />
          ))}
        </div>
      </div>
    </section>
  );
}

function ProjectBrowseCard({ project, index, priority }: { project: Project; index: string; priority?: boolean }) {
  return (
    <article data-project-card>
      <div className="group block">
        <div className="relative aspect-[16/10] overflow-hidden bg-mist">
          <ProjectPhoto
            project={project}
            sizes="(min-width: 1024px) 23vw, (min-width: 640px) 48vw, 100vw"
            priority={priority}
          />
          <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-navy/70 via-navy/10 to-transparent opacity-80" />
          <div className="pointer-events-none absolute inset-0 ring-1 ring-inset ring-ink/[0.07]" />
          {/* The caption strip stays as it was, but no longer swallows clicks: the arrows under
              it sit at the vertical centre and keep their own hit area. */}
          <div className="pointer-events-none absolute inset-x-0 bottom-0 flex items-end justify-between gap-3 p-4">
            <div className="min-w-0">
              <p className="eyebrow text-white/55">
                <span className="text-bright">{index}</span>
                {project.client_name ? <span className="ml-3 truncate">{project.client_name}</span> : null}
              </p>
              <h3 className="mt-2 text-[1.15rem] font-medium leading-snug tracking-tight text-white sm:text-[1.25rem]">{project.title}</h3>
            </div>
          </div>
        </div>
        <p className="mt-3 line-clamp-2 text-sm leading-6 text-muted">{project.summary}</p>
      </div>
    </article>
  );
}
