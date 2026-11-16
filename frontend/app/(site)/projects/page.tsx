import type { Metadata } from "next";
import Link from "next/link";
import { Search } from "lucide-react";
import { Chip } from "@/components/site/chip";
import { InquiryBand } from "@/components/site/inquiry-band";
import { PageHero } from "@/components/site/page-hero";
import { ProjectRow } from "@/components/site/project-row";
import { Reveal } from "@/components/site/reveal";
import { getDivisions, getProjects } from "@/lib/content";
import { pad } from "@/lib/utils";

export const metadata: Metadata = {
  title: "Projects",
  description: "Projects by ASCOM International, including firefighting vehicles, vehicle bodies, cycle boats and a prefabricated site.",
  alternates: { canonical: "/projects" },
};

function query(params: Record<string, string | undefined>) {
  const search = new URLSearchParams();
  Object.entries(params).forEach(([key, value]) => {
    if (value) search.set(key, value);
  });
  const value = search.toString();
  return value ? `/projects?${value}` : "/projects";
}

export default async function ProjectsPage({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  const params = await searchParams;
  const projects = getProjects({ q: params.q, division: params.division });
  const all = getProjects();
  const divisions = getDivisions().filter((division) => all.some((project) => project.division?.slug === division.slug));
  const filtered = Boolean(params.q || params.division);
  const photographs = all.reduce((total, project) => total + (project.images?.length ?? 0), 0);
  const clients = new Set(all.map((project) => project.client_name).filter(Boolean));

  const rows = divisions
    .map((division) => ({
      division,
      projects: projects.filter((project) => project.division?.slug === division.slug),
    }))
    .filter((row) => row.projects.length > 0);

  const uncategorized = projects.filter((project) => !project.division?.slug);

  return (
    <>
      <PageHero
        variant="plain"
        kicker="Portfolio"
        title={
          <>
            Projects <span className="text-ink/50">across ASCOM&apos;s businesses.</span>
          </>
        }
        text="Browse by business category. Vehicles, equipment, branding and site work, each shown with its photographs."
        crumbs={[{ href: "/", label: "Home" }, { label: "Projects" }]}
        facts={[
          { label: "Projects", value: pad(all.length) },
          { label: "Photographs", value: pad(photographs) },
          { label: "Businesses", value: pad(divisions.length) },
          { label: "Clients named", value: pad(clients.size) },
        ]}
      />

      <section className="bg-foam">
        <div className="sticky top-[64px] z-30 border-b border-line bg-foam/90 backdrop-blur-xl lg:top-[76px]">
          <div className="shell flex flex-col gap-4 py-4 lg:flex-row lg:items-center lg:justify-between">
            <div className="no-scrollbar -mx-5 flex gap-2 overflow-x-auto px-5 sm:-mx-8 sm:px-8 lg:mx-0 lg:flex-wrap lg:px-0">
              <Chip href={query({ q: params.q })} active={!params.division} count={all.length}>
                All
              </Chip>
              {divisions.map((division) => (
                <Chip key={division.slug} href={query({ q: params.q, division: division.slug })} active={params.division === division.slug} count={all.filter((project) => project.division?.slug === division.slug).length}>
                  {division.name}
                </Chip>
              ))}
            </div>
            <form action="/projects" className="flex w-full shrink-0 items-center border border-line bg-white focus-within:border-ink/50 lg:w-80">
              {params.division ? <input type="hidden" name="division" value={params.division} /> : null}
              <label className="sr-only" htmlFor="q">
                Search projects
              </label>
              <Search className="ml-4 h-4 w-4 shrink-0 text-muted" strokeWidth={1.75} aria-hidden />
              <input id="q" name="q" defaultValue={params.q || ""} placeholder="Search projects" className="h-10 w-full bg-transparent px-3 text-sm outline-none placeholder:text-muted/80" />
              <button type="submit" className="h-10 shrink-0 border-l border-line px-4 text-[0.8125rem] font-medium transition-colors hover:bg-navy hover:text-white">
                Search
              </button>
            </form>
          </div>
        </div>

        <div className="py-12 lg:py-16">
          {filtered ? (
            <div className="shell mb-10 flex flex-wrap items-center gap-x-6 gap-y-2 text-sm text-muted">
              <p>
                <span className="font-medium text-ink">{projects.length}</span> {projects.length === 1 ? "project" : "projects"}
                {params.q ? (
                  <>
                    {" "}
                    matching <span className="text-ink">&ldquo;{params.q}&rdquo;</span>
                  </>
                ) : null}
              </p>
              <Link href="/projects" className="link-underline text-ink">
                Clear filters
              </Link>
            </div>
          ) : null}

          {projects.length === 0 ? (
            <div className="shell">
              <div className="border border-dashed border-ink/20 bg-white px-8 py-16 text-center">
                <p className="text-xl font-medium tracking-tight">No projects match that search.</p>
                <p className="mt-2 text-sm text-muted">Try another word, or show all projects.</p>
              </div>
            </div>
          ) : (
            <div className="flex flex-col gap-12 lg:gap-16">
              {rows.map((row, index) => (
                <Reveal key={row.division.slug} delay={Math.min(index, 3) * 0.05}>
                  <ProjectRow
                    index={pad(index + 1)}
                    title={row.division.name}
                    projects={row.projects}
                    href={`/businesses/${row.division.slug}`}
                  />
                </Reveal>
              ))}
              {uncategorized.length > 0 ? (
                <Reveal delay={0.1}>
                  <ProjectRow index={pad(rows.length + 1)} title="Other Projects" projects={uncategorized} />
                </Reveal>
              ) : null}
            </div>
          )}
        </div>
      </section>

      <InquiryBand />
    </>
  );
}
