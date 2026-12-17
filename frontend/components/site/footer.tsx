import { ArrowUp, ArrowUpRight } from "lucide-react";
import Link from "next/link";
import type { Company, Division } from "@/lib/types";
import { cn } from "@/lib/utils";

const companyLinks = [
  ["/about", "About Us"],
  ["/businesses", "Businesses"],
  ["/products", "Products & Solutions"],
  ["/projects", "Projects"],
  ["/resources", "Resources"],
  ["/careers", "Careers"],
  ["/contact", "Contact"],
  ["/code-of-conduct", "Code of conduct"],
];

export function Footer({ company, divisions }: { company: Company; divisions: Division[] }) {
  const nav = divisions.filter((item) => item.show_in_navigation !== false);
  return (
    <footer className="relative isolate overflow-hidden bg-midnight text-white">
      <div className="shell relative grid grid-cols-2 gap-x-6 gap-y-7 pt-8 lg:grid-cols-12 lg:pt-10">
        <div aria-hidden className="pointer-events-none absolute inset-x-0 bottom-0 -z-10 select-none overflow-hidden">
          <p className="-mb-[3.4vw] font-display text-[16vw] font-semibold leading-[0.8] tracking-[-0.065em] text-white/[0.04] xl:text-[15rem] xl:-mb-14">ASCOM</p>
        </div>
        <div className="relative col-span-2 flex flex-col lg:col-span-3 lg:pr-8">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/media/brand/ascom-logo.png" alt="ASCOM International" className="h-9 w-auto max-w-none self-start brightness-0 invert" />
          <p className="mt-3 max-w-sm text-[0.8125rem] leading-5 text-white/60">{company.summary}</p>
          {/* The two marks shown in the header sit beside the inquiry link while the columns are
              stacked, then drop into the empty space below it at lg, where the contact column sets
              the row height. Either way they reuse the header's artwork at a smaller size. */}
          <div className="mt-3 flex items-center justify-between gap-3 sm:mt-3.5 lg:mt-auto lg:pt-8">
            <Link href="/contact" className="group/cta inline-flex items-center gap-2.5 border-b border-white/30 pb-0.5 text-[0.8125rem] font-medium transition-colors hover:border-white">
              Request an Inquiry
              <ArrowUpRight className="h-3.5 w-3.5 transition-transform duration-500 ease-out-expo group-hover/cta:-translate-y-0.5 group-hover/cta:translate-x-0.5" strokeWidth={1.75} aria-hidden />
            </Link>
            <div className="flex shrink-0 items-center gap-3 sm:gap-4">
              {/* Trim-cropped at its edges, so the ISO mark needs a slightly smaller box to sit level. */}
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src="/media/brand/iso-certification.png" alt="ISO 9001 certified company" className="h-6 w-auto max-w-none shrink-0 sm:h-7" />
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src="/media/brand/partnering-in-pakistan.png"
                alt="Partnering in Pakistan's Rise and Progress"
                className="h-6 w-auto max-w-none shrink-0 sm:h-7"
              />
            </div>
          </div>
        </div>

        <FooterList title="Company" className="relative col-span-1 lg:col-span-3" twoCol>
          {companyLinks.map(([href, label]) => (
            <li key={href}>
              <Link href={href} className="link-underline text-white/70 transition-colors hover:text-white">
                {label}
              </Link>
            </li>
          ))}
        </FooterList>

        <FooterList title="Businesses" className="relative col-span-1 lg:col-span-3">
          {nav.map((item) => (
            <li key={item.slug}>
              <Link href={`/businesses/${item.slug}`} className="link-underline text-white/70 transition-colors hover:text-white">
                {item.name}
              </Link>
            </li>
          ))}
        </FooterList>

        <div className="relative col-span-2 text-[0.8125rem] leading-[1.15rem] text-white/65 lg:col-span-3">
          <h2 className="eyebrow text-white/40">Contact</h2>
          <dl className="mt-2.5 grid gap-2.5">
            <div>
              <dt className="text-white">Head office</dt>
              <dd>{company.head_office_address}</dd>
            </div>
            <div>
              <dt className="text-white">Factory</dt>
              <dd>{company.factory_address}</dd>
            </div>
            <div>
              <dt className="sr-only">Phone and email</dt>
              <dd className="grid">
                <a href={`tel:${company.phone_primary.replace(/[^\d+]/g, "")}`} className="link-underline w-fit text-white">
                  {company.phone_primary}
                </a>
                {company.phone_mobile ? (
                  <a href={`tel:${company.phone_mobile.replace(/[^\d+]/g, "")}`} className="link-underline w-fit text-white">
                    {company.phone_mobile}
                  </a>
                ) : null}
                <a href={`mailto:${company.email_primary}`} className="link-underline w-fit text-white">
                  {company.email_primary}
                </a>
              </dd>
            </div>
            <div>
              <dt className="text-white">Hours</dt>
              <dd>
                {company.hours_weekday}
                <br />
                {company.hours_sunday}
              </dd>
            </div>
            <div>
              <dt className="text-white">Careers</dt>
              <dd>
                <a href={`mailto:${company.email_careers}`} className="link-underline">
                  {company.email_careers}
                </a>
              </dd>
            </div>
          </dl>
        </div>

        <div className="relative col-span-2 flex flex-wrap items-center justify-between gap-x-6 gap-y-1 border-t border-white/10 pt-3 pb-4 text-[0.6875rem] text-white/45 lg:col-span-12">
          <p>© {new Date().getFullYear()} ASCOM International. All rights reserved.</p>
          <div className="flex items-center gap-5">
            {company.facebook_url ? (
              <a href={company.facebook_url} rel="noreferrer" target="_blank" className="inline-flex items-center gap-1 transition-colors hover:text-white">
                Facebook
                <ArrowUpRight className="h-3 w-3" strokeWidth={1.75} aria-hidden />
              </a>
            ) : null}
            <a href="#top" className="inline-flex items-center gap-1 transition-colors hover:text-white">
              Back to top
              <ArrowUp className="h-3 w-3" strokeWidth={1.75} aria-hidden />
            </a>
          </div>
        </div>
      </div>
    </footer>
  );
}

function FooterList({ title, className, children, twoCol = false }: { title: string; className?: string; children: React.ReactNode; twoCol?: boolean }) {
  return (
    <div className={className}>
      <h2 className="eyebrow text-white/40">{title}</h2>
      <ul className={cn("mt-2.5 grid gap-1 text-[0.8125rem] leading-5", twoCol && "lg:grid-cols-2 lg:gap-x-4")}>{children}</ul>
    </div>
  );
}
