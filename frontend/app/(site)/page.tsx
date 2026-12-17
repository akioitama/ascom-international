import type { Metadata } from "next";
import Link from "next/link";
import {
  BadgeCheck,
  Building2,
  Cog,
  Compass,
  Factory,
  Layers,
  MapPin,
  MessageSquare,
  RefreshCw,
  ShieldCheck,
  Signpost,
  Truck,
  Users,
  type LucideIcon,
} from "lucide-react";
import { DivisionIndex } from "@/components/site/division-index";
import { GridFill } from "@/components/site/grid-fill";
import { InquiryBand } from "@/components/site/inquiry-band";
import { Photo } from "@/components/site/photo";
import { Reveal } from "@/components/site/reveal";
import { SectionHeading } from "@/components/site/section-heading";
import { Button } from "@/components/ui/button";
import { getHome, getProducts, getProjects } from "@/lib/content";
import type { HomePayload } from "@/lib/types";
import { cn, numberWord, pad, paragraphs } from "@/lib/utils";

export const metadata: Metadata = {
  title: "Delivering Excellence Across Industries.",
  description: "ASCOM International supplies signage, materials, equipment and road safety, and also manufactures, builds and supplies technology.",
  alternates: { canonical: "/" },
};

const valueIcons: Record<string, LucideIcon> = {
  refresh: RefreshCw,
  compass: Compass,
  badge: BadgeCheck,
  users: Users,
  message: MessageSquare,
  shield: ShieldCheck,
};

function splitTitle(title: string) {
  const index = title.indexOf(", ");
  if (index < 0) return [title, ""] as const;
  return [title.slice(0, index + 1), title.slice(index + 2)] as const;
}

function reasonIcon(title: string): LucideIcon {
  const value = title.toLowerCase();
  if (value.includes("signage")) return Signpost;
  if (value.includes("discipline")) return Layers;
  if (value.includes("oem")) return Cog;
  if (value.includes("vehicle")) return Truck;
  if (value.includes("factory")) return MapPin;
  if (value.includes("manufactur")) return Factory;
  return ShieldCheck;
}

export default function HomePage() {
  const { profile, settings, values, divisions, highlights, organizations, statistics } = getHome();
  const byOrder = <T extends { sort_order?: number }>(a: T, b: T) => (a.sort_order ?? 0) - (b.sort_order ?? 0);
  const reasons = highlights.filter((item) => item.group_key === "why").sort(byOrder);
  const clients = organizations.filter((item) => item.kind === "client");
  const registrations = organizations.filter((item) => item.kind === "registration").sort(byOrder);
  // The registrations sit in two balanced rows of seven, split by sort order. Row membership
  // follows sort order only; every logo, registration or client, is shown black until hover.
  const registrationRows = [registrations.slice(0, 7), registrations.slice(7)].filter((row) => row.length > 0);
  const [titleLead, titleRest] = splitTitle(settings.hero_title);
  const office = profile.head_office_address.split(",").slice(1, 3).join(",").trim();
  const facts = [
    { label: "Signage media since", value: String(profile.signage_since_year ?? "") },
    { label: "Business divisions", value: pad(divisions.length) },
    { label: "Documented projects", value: pad(getProjects().length) },
    { label: "Catalogued products and solutions", value: String(getProducts().length) },
    ...statistics.map((item) => ({ label: item.label, value: item.value })),
  ].filter((item) => item.value);
  const intro = paragraphs(settings.intro_body);
  // The hero's additional introduction is its own supplied line: the company profile
  // documents welcome, not a repeat of the company section's opening paragraph.
  const heroIntro = paragraphs(settings.hero_intro)[0];
  return (
    <>
      <section className="relative isolate flex min-h-[88svh] flex-col overflow-hidden bg-navy text-white lg:min-h-[max(660px,88svh)]">
        <Photo
          src="/media/brand/hero-journey.jpg"
          alt="Freight trucks on a lit highway beneath overhead sign panels. Homepage visual for trade and safer journeys, not one ASCOM project."
          priority
          grade={false}
          sizes="100vw"
          position="62% 50%"
          className="absolute inset-0 -z-20"
          imgClassName="animate-hero-zoom"
        />
        <div className="absolute inset-0 -z-10 bg-gradient-to-r from-navy/95 via-navy/60 to-navy/0" />
        <div className="absolute inset-0 -z-10 bg-gradient-to-t from-navy via-navy/0 to-navy/60" />

        <div className="shell flex flex-1 flex-col justify-end pb-10 pt-[120px] lg:pb-12 lg:pt-[140px]">
          <div className="grid items-end gap-8 lg:grid-cols-12 lg:gap-6">
            <div className="lg:col-span-9 xl:col-span-8">
              <p className="eyebrow flex animate-rise items-center gap-3 text-white/70">
                <span className="inline-block h-px w-10 bg-bright" />
                {settings.hero_kicker}
              </p>
              <h1 className="mt-5 animate-rise text-display font-medium [animation-delay:120ms]">
                <span className="block">{titleLead}</span>
                {titleRest ? <span className="block text-white/55">{titleRest}</span> : null}
              </h1>
              {/* Supporting line under the title. Rendered only when supplied, so the hero can
                  run on the title (and any hero introduction) alone without an empty paragraph. */}
              {settings.hero_text ? (
                <p className="mt-5 max-w-xl animate-rise text-lead text-white/75 [animation-delay:240ms]">{settings.hero_text}</p>
              ) : null}
              {/* Supplied hero introduction. It sits under the supporting text in the same
                  column and keeps the existing body type, stepped back one tone. Rendered only
                  when supplied, so the hero can run on the title and supporting line alone. */}
              {heroIntro ? (
                <p className="mt-3.5 max-w-xl animate-rise text-[0.9375rem] leading-6 text-white/60 [animation-delay:300ms]">{heroIntro}</p>
              ) : null}
              <div className="mt-7 flex animate-rise flex-wrap gap-3 [animation-delay:360ms]">
                <Button href="/businesses" variant="light" size="lg">
                  Explore Our Capabilities
                </Button>
                <Button href="/contact" variant="ghost" size="lg">
                  Contact Our Team
                </Button>
              </div>
            </div>
            <dl className="hidden animate-rise gap-5 border-l border-white/15 pl-6 [animation-delay:480ms] lg:col-span-3 lg:col-start-10 lg:grid xl:col-start-10">
              <div>
                <dt className="eyebrow text-white/45">Head office</dt>
                <dd className="mt-1.5 text-sm text-white/85">{office || "Lahore, Pakistan"}</dd>
              </div>
              <div>
                <dt className="eyebrow text-white/45">Factory</dt>
                <dd className="mt-1.5 text-sm text-white/85">Sundar Industrial Estate</dd>
              </div>
              <div>
                <dt className="eyebrow text-white/45">Signage media</dt>
                <dd className="mt-1.5 text-sm text-white/85">Since {profile.signage_since_year}</dd>
              </div>
            </dl>
          </div>
        </div>

        <nav aria-label="Businesses" className="relative border-t border-white/12 bg-navy/45 backdrop-blur-md">
          <ul className="shell no-scrollbar flex overflow-x-auto lg:grid lg:grid-cols-8 lg:overflow-visible">
            {divisions.map((division, index) => (
              <li key={division.slug} className={cn("shrink-0 lg:min-w-0", index > 0 && "border-l border-white/10")}>
                <Link
                  href={`/businesses/${division.slug}`}
                  className={cn("group flex h-full w-44 flex-col gap-1.5 py-3 transition-colors hover:bg-white/[0.04] lg:w-auto", index === 0 ? "pr-4" : "px-4")}
                >
                  <span className="eyebrow text-white/40 transition-colors group-hover:text-bright">{pad(index + 1)}</span>
                  <span className="text-[0.8125rem] font-medium leading-snug text-white/75 transition-colors group-hover:text-white">{division.name}</span>
                </Link>
              </li>
            ))}
          </ul>
        </nav>
      </section>

      {facts.length > 0 ? (
        <section className="border-b border-line bg-white">
          <dl className={cn("shell grid grid-cols-2", facts.length >= 4 ? "lg:grid-cols-4" : "lg:grid-cols-3")}>
            {facts.map((fact, index) => (
              <div
                key={fact.label}
                className={cn(
                  "flex flex-col-reverse justify-end gap-1.5 border-line py-5 lg:py-7",
                  index % 2 === 1 && "border-l pl-5 lg:pl-8",
                  index > 1 && "border-t lg:border-t-0",
                  index > 0 && "lg:border-l lg:pl-8",
                )}
              >
                <dt className="eyebrow text-muted">{fact.label}</dt>
                <dd className="text-[2rem] font-medium leading-none tracking-[-0.045em] text-ink lg:text-[2.6rem]">{fact.value}</dd>
              </div>
            ))}
          </dl>
        </section>
      ) : null}

      <section className="bg-paper">
        <div className="shell py-9 lg:py-12">
          <div className="grid gap-6 lg:grid-cols-12 lg:gap-8">
            <Reveal className="flex flex-col lg:col-span-5 lg:pr-4">
              <p className="eyebrow flex items-center gap-3 text-muted">
                <span className="text-blue">(01)</span>
                <span>{settings.intro_kicker}</span>
              </p>
              {/* The heading carries three sentences, so it wraps at three lines rather than
                  stacking one word per line on narrow screens. The title scale is unchanged. */}
              <h2 className="mt-3 max-w-[19ch] text-balance text-title font-medium">{settings.intro_title}</h2>
            </Reveal>
            <Reveal className="lg:col-span-7" delay={0.08}>
              <div className="border-t border-line pt-5">
                {intro.slice(0, 1).map((paragraph) => (
                  <p key={paragraph.slice(0, 40)} className="max-w-[62ch] text-[1.0625rem] leading-[1.6] text-ink">
                    {paragraph}
                  </p>
                ))}
                {/* The introduction opens with the company's own summary, so the action sits with
                    the opening paragraph and any supporting paragraphs keep the full column
                    width. The button and type styles are unchanged. */}
                <div className="mt-3">
                  <Button href="/about" variant="line" className="shrink-0 self-start">
                    Read More
                  </Button>
                </div>
                {intro.slice(1).map((paragraph) => (
                  <p key={paragraph.slice(0, 40)} className="mt-4 max-w-[62ch] text-[0.9375rem] leading-[1.6] text-muted">
                    {paragraph}
                  </p>
                ))}
              </div>
            </Reveal>
          </div>

          {reasons.length > 0 ? (
            <Reveal className="mt-8 lg:mt-10">
              <h3 className="eyebrow text-ink">Why work with ASCOM</h3>
              <ol className="mt-3 grid gap-px border border-ink/15 bg-ink/15 sm:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-6">
                {reasons.map((item, index) => {
                  const Icon = reasonIcon(item.title);
                  return (
                    <li key={item.id} className="flex flex-col bg-paper p-4 transition-colors duration-500 hover:bg-white">
                      <div className="flex items-center justify-between gap-3">
                        <span className="grid h-8 w-8 place-items-center border border-ink/15 text-blue">
                          <Icon className="h-3.5 w-3.5" strokeWidth={1.5} aria-hidden />
                        </span>
                        <span className="eyebrow text-muted">{pad(index + 1)}</span>
                      </div>
                      <h4 className="mt-3 text-[0.9375rem] font-medium leading-snug tracking-tight">{item.title}</h4>
                      <p className="mt-1.5 text-[0.8125rem] leading-5 text-muted">{item.summary}</p>
                    </li>
                  );
                })}
              </ol>
            </Reveal>
          ) : null}

          {/* Certification band. The company confirmed the ISO 9001:2015 certification on
              16 December 2026, which overrides the earlier "do not publish" note in
              docs/verification-needed.md. Keep this wording accurate: it is a certification
              claim on a public page. */}
          <Reveal className="mt-8 lg:mt-10">
            <div className="flex flex-col gap-5 border-t border-ink/15 pt-5 sm:flex-row sm:items-center sm:justify-between sm:gap-8">
              <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:gap-5">
                {/* Fixed square box: the mark is nearly 1:1, and Preflight's `max-width: 100%`
                    would otherwise stretch it to the row width on narrow screens. */}
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src="/media/brand/iso-certification.png"
                  alt="ISO certified company mark"
                  className="h-16 w-16 max-w-none shrink-0 object-contain lg:h-20 lg:w-20"
                />
                <div>
                  <p className="eyebrow text-blue">ISO certified company</p>
                  <h3 className="mt-2 text-title font-medium">Certified processes, documented work.</h3>
                  <p className="mt-2 max-w-[58ch] text-[0.9375rem] leading-6 text-muted">
                    ASCOM International holds ISO certification. Production, quality checks and delivery are run to a documented management system, from the Sundar Industrial Estate factory through to site.
                  </p>
                </div>
              </div>
              <Button href="/about" variant="line" className="shrink-0 self-start sm:self-center">
                About the company
              </Button>
            </div>
          </Reveal>
        </div>
      </section>

      <section className="bg-navy text-white">
        <div className="shell py-9 lg:py-12">
          <DivisionIndex
            header={
              <Reveal>
                <SectionHeading
                  tone="dark"
                  index="02"
                  label="Businesses"
                  layout="stack"
                  compact
                  className="lg:flex-col lg:items-start lg:justify-start"
                  title={
                    <>
                      {numberWord(divisions.length)} businesses, <span className="text-white/45">one company.</span>
                    </>
                  }
                  action={{ href: "/businesses", label: "All businesses" }}
                />
              </Reveal>
            }
            items={divisions.map((division) => ({
              slug: division.slug,
              name: division.name,
              summary: division.summary,
              image: division.hero_image,
              caption: division.hero_caption,
              company: division.hero_is_company_photo,
            }))}
          />
        </div>
      </section>

      <section className="bg-paper">
        <div className="shell py-9 lg:py-12">
          <Reveal>
            <SectionHeading
              index="03"
              label="Clients and registrations"
              compact
              title={
                <>
                  Markets served, <span className="text-ink/50">registrations and clients.</span>
                </>
              }
              intro={settings.organization_note}
            />
          </Reveal>

          <div className="mt-8 grid gap-4 lg:mt-10 lg:grid-cols-12 lg:gap-6">
            <div className="flex items-baseline gap-3 lg:col-span-3 lg:block">
              <h3 className="eyebrow text-ink">Registrations</h3>
              <p className="text-sm text-muted lg:mt-1.5">{registrations.length} registration bodies</p>
            </div>
            {/* One hairline stack. Both rows are grids inside this same flex container with a 1px
                gap, and the container's line-coloured background shows through every gap, so each
                column boundary in both rows is the same 1px line and the rows meet on a single 1px
                seam. Cells paint white over that ground; the fill cells keep the paper tone. Any
                per-cell border would double these lines, so separators stay on this one rule. */}
            <div className="flex flex-col gap-px overflow-hidden rounded-[1px] border border-line bg-line lg:col-span-9">
              {registrationRows.map((row, index) => (
                <LogoGrid
                  key={index === 0 ? "registrations" : `registrations-${index}`}
                  items={row}
                  cols={{ base: 4, sm: 4, xl: 7 }}
                  className="auto-rows-fr border-0 sm:grid-cols-4 xl:grid-cols-7"
                  bordered={false}
                />
              ))}
            </div>
          </div>
          <div className="mt-5 grid gap-4 lg:grid-cols-12 lg:gap-6">
            <div className="flex items-baseline gap-3 lg:col-span-3 lg:block">
              <h3 className="eyebrow text-ink">Clients</h3>
              <p className="text-sm text-muted lg:mt-1.5">{clients.length} organisations</p>
            </div>
            <LogoGrid items={clients} cols={{ base: 3, sm: 6, lg: 6, xl: 6 }} className="sm:grid-cols-6 lg:col-span-9 lg:grid-cols-6 xl:grid-cols-6" />
          </div>
        </div>
      </section>

      <section className="bg-white">
        <div className="shell py-9 lg:py-12">
          <Reveal>
            <SectionHeading
              index="04"
              label="Values"
              compact
              title={
                <>
                  The values <span className="text-ink/50">ASCOM works by.</span>
                </>
              }
            />
          </Reveal>
          <Reveal className="mt-8 lg:mt-10">
            <ol className="grid gap-px border border-ink/15 bg-ink/15 sm:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-6">
              {values.map((value, index) => {
                const Icon = valueIcons[value.icon_key] ?? ShieldCheck;
                return (
                  <li key={value.id} className="flex flex-col bg-white p-4 transition-colors duration-500 hover:bg-paper">
                    <div className="flex items-center justify-between gap-3">
                      <span className="grid h-8 w-8 place-items-center border border-ink/15 text-blue">
                        <Icon className="h-3.5 w-3.5" strokeWidth={1.5} aria-hidden />
                      </span>
                      <span className="eyebrow text-muted">{pad(index + 1)}</span>
                    </div>
                    <h3 className="mt-3 text-[0.9375rem] font-medium leading-snug tracking-tight">{value.title}</h3>
                    <p className="mt-1.5 text-[0.8125rem] leading-5 text-muted">{value.description}</p>
                  </li>
                );
              })}
            </ol>
          </Reveal>
        </div>
      </section>

      <InquiryBand title={settings.cta_title} text={settings.cta_text} />
    </>
  );
}

function LogoGrid({
  items,
  cols,
  className,
  bordered = true,
}: {
  items: HomePayload["organizations"];
  cols: React.ComponentProps<typeof GridFill>["cols"];
  className?: string;
  bordered?: boolean;
}) {
  return (
    <ul className={cn("grid grid-cols-3 auto-rows-fr gap-px bg-line", bordered && "border border-line", className)}>
      {items.map((item) => (
        <li key={item.id} className="group flex min-h-[4.75rem] flex-col items-center justify-center gap-1.5 bg-white px-1.5 py-2.5 sm:min-h-[5.5rem] sm:px-2">
          {item.logo_url ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={item.logo_url}
              alt={item.name}
              loading="lazy"
              className={cn(
                "h-7 w-full object-contain transition-[filter,opacity] duration-500 sm:h-9",
                // One treatment for every logo: black by default, full colour on hover, and back
                // to black when the pointer leaves. The flag is absent everywhere, so it never
                // opts a logo out of this effect on the homepage.
                !item.is_colored && "lg:opacity-80 lg:grayscale lg:group-hover:opacity-100 lg:group-hover:grayscale-0",
              )}
            />
          ) : (
            <span aria-hidden className="grid h-7 w-full place-items-center sm:h-9">
              <Building2 className="h-5 w-5 text-ink/20 sm:h-6 sm:w-6" strokeWidth={1.25} />
            </span>
          )}
          <span className="text-center text-[0.5625rem] leading-[0.8rem] text-muted sm:text-[0.625rem] sm:leading-3">{item.name}</span>
        </li>
      ))}
      <GridFill count={items.length} cols={cols} />
    </ul>
  );
}
