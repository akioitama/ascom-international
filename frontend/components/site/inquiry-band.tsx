import { ArrowUpRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { getCompany } from "@/lib/content";

export function InquiryBand({
  title = "Have a Project in Mind?",
  text = "Connect with our team to discuss your engineering, manufacturing or infrastructure requirements.",
}: {
  title?: string;
  text?: string;
}) {
  const { profile } = getCompany();
  const tel = (value: string) => `tel:${value.replace(/[^\d+]/g, "")}`;
  const rows = [
    { label: "Office", value: profile.phone_primary, href: tel(profile.phone_primary) },
    { label: "Email", value: profile.email_primary, href: `mailto:${profile.email_primary}` },
  ].filter((row) => row.value);
  return (
    <section className="relative isolate overflow-hidden bg-navy text-white">
      <div aria-hidden className="absolute inset-0 -z-10 bg-blueprint [mask-image:linear-gradient(to_bottom,black_10%,transparent_90%)]" />
      <div aria-hidden className="absolute -right-48 -top-40 -z-10 h-[560px] w-[560px] rounded-full bg-signal/20 blur-[140px]" />
      <div className="shell grid gap-6 py-8 lg:grid-cols-12 lg:items-center lg:gap-6 lg:py-10">
        <div className="lg:col-span-7">
          <p className="eyebrow flex items-center gap-3 text-white/55">
            <span className="inline-block h-px w-8 bg-bright" />
            Inquiry
          </p>
          <h2 className="mt-3 max-w-3xl text-title font-medium">{title}</h2>
          <p className="mt-2 max-w-xl text-[0.98rem] leading-6 text-white/65">{text}</p>
          <Button href="/contact" variant="light" size="md" className="mt-4">
            Get in Touch
          </Button>
        </div>
        <ul className="border-t border-white/12 lg:col-span-5 lg:self-center">
          {rows.map((row) => (
            <li key={row.label} className="border-b border-white/12 last:border-b-0">
              <a href={row.href} className="group/row flex items-center justify-between gap-4 py-2.5">
                <span className="eyebrow w-14 shrink-0 text-white/45">{row.label}</span>
                <span className="mr-auto text-[0.9375rem] font-medium tracking-tight">{row.value}</span>
                <ArrowUpRight className="h-4 w-4 shrink-0 text-white/40 transition-[transform,color] duration-500 ease-out-expo group-hover/row:-translate-y-0.5 group-hover/row:translate-x-0.5 group-hover/row:text-bright" strokeWidth={1.5} aria-hidden />
              </a>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
