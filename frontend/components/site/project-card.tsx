import { Photo } from "@/components/site/photo";
import { ProjectPhoto } from "@/components/site/project-photo";
import type { ProjectCard as Project } from "@/lib/types";
import { cn } from "@/lib/utils";

// A project as a fixed card. Nothing here navigates: the project's photographs are browsed in
// place with the arrows inside the image area, and the title and summary sit under it exactly as
// before. The card is not a link, so a click on the picture, title or summary does nothing.
export function ProjectCard({
  project,
  index,
  image,
  ratio = "aspect-[4/3]",
  size = "md",
  sizes = "(min-width: 1024px) 33vw, (min-width: 640px) 50vw, 100vw",
  tone = "light",
  priority = false,
  className,
}: {
  project: Project;
  index?: string;
  image?: string | null;
  ratio?: string;
  size?: "md" | "lg";
  sizes?: string;
  tone?: "light" | "dark";
  priority?: boolean;
  className?: string;
}) {
  const dark = tone === "dark";
  return (
    <article className={cn("group", className)}>
      <div className="block">
        <div className={cn("relative overflow-hidden", dark ? "bg-deep" : "bg-mist", ratio)}>
          {image ? (
            <Photo src={image} alt={project.title} sizes={sizes} priority={priority} className="absolute inset-0" />
          ) : (
            <ProjectPhoto project={project} index={index} sizes={sizes} priority={priority} />
          )}
          <div className={cn("pointer-events-none absolute inset-0 ring-1 ring-inset", dark ? "ring-white/10" : "ring-ink/[0.07]")} />
        </div>
        <div className="mt-5 grid gap-2.5">
          <div className={cn("eyebrow grid gap-1", dark ? "text-white/50" : "text-muted")}>
            <p className="flex gap-3">
              {index ? <span className={dark ? "text-bright" : "text-blue"}>{index}</span> : null}
              {project.division?.name ? <span className="truncate">{project.division.name}</span> : null}
            </p>
            <p aria-hidden={!project.client_name} className={cn("truncate", dark ? "text-white/35" : "text-muted/70")}>
              {project.client_name || "\u00a0"}
            </p>
          </div>
          <h3
            className={cn(
              "font-medium tracking-tight",
              dark ? "text-white" : "text-ink",
              size === "lg" ? "text-[1.9rem] leading-[1.08] md:text-[2.5rem]" : "text-[1.5rem] leading-[1.15]",
            )}
          >
            {project.title}
          </h3>
          <p className={cn("max-w-xl", dark ? "text-white/60" : "text-muted", size === "lg" ? "text-base leading-7" : "text-sm leading-6")}>{project.summary}</p>
        </div>
      </div>
    </article>
  );
}
