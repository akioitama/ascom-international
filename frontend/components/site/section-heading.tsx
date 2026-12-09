import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { cn } from "@/lib/utils";

export function SectionHeading({
  index,
  label,
  title,
  intro,
  action,
  tone = "light",
  layout = "split",
  compact = false,
  className,
}: {
  index?: string;
  label: string;
  title: React.ReactNode;
  intro?: React.ReactNode;
  action?: { href: string; label: string };
  tone?: "light" | "dark";
  layout?: "split" | "stack";
  compact?: boolean;
  className?: string;
}) {
  const dark = tone === "dark";
  const headingClass = compact ? "text-title" : "text-headline";
  const eyebrow = (
    <p className={cn("eyebrow flex items-center gap-3", dark ? "text-white/55" : "text-muted")}>
      {index ? <span className={dark ? "text-bright" : "text-blue"}>({index})</span> : null}
      <span>{label}</span>
    </p>
  );
  const link = action ? (
    <Link
      href={action.href}
      className={cn(
        "group/action inline-flex shrink-0 items-center gap-3 border-b pb-1 text-sm font-medium transition-colors",
        dark ? "border-white/30 text-white hover:border-white" : "border-ink/25 text-ink hover:border-ink",
      )}
    >
      {action.label}
      <ArrowRight aria-hidden className="h-4 w-4 transition-transform duration-500 ease-out-expo group-hover/action:translate-x-1" strokeWidth={1.75} />
    </Link>
  ) : null;

  if (layout === "stack") {
    return (
      <div className={cn("flex flex-col md:flex-row md:items-end md:justify-between", compact ? "gap-4" : "gap-6", className)}>
        <div className="max-w-4xl">
          {eyebrow}
          <h2 className={cn(compact ? "mt-3" : "mt-5", headingClass, "font-medium")}>{title}</h2>
          {intro ? <div className={cn(compact ? "mt-3" : "mt-6", "max-w-2xl", compact ? "text-[0.98rem] leading-6" : "text-lead", dark ? "text-white/65" : "text-muted")}>{intro}</div> : null}
        </div>
        {link}
      </div>
    );
  }

  return (
    <div className={cn("grid lg:grid-cols-12 lg:gap-x-6", compact ? "gap-4" : "gap-6", className)}>
      <div className={cn("lg:col-span-3", compact ? "pt-1" : "pt-2")}>{eyebrow}</div>
      <div className="lg:col-span-9">
        <div className={cn("flex flex-col md:flex-row md:items-end md:justify-between", compact ? "gap-4 md:gap-8" : "gap-6 md:gap-10")}>
          <h2 className={cn("max-w-4xl", headingClass, "font-medium")}>{title}</h2>
          {link}
        </div>
        {intro ? <div className={cn(compact ? "mt-3 text-[0.98rem] leading-6" : "mt-6 text-lead", "max-w-2xl", dark ? "text-white/65" : "text-muted")}>{intro}</div> : null}
      </div>
    </div>
  );
}
