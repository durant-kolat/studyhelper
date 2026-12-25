import Link from "next/link";
import type { LucideIcon } from "lucide-react";

/** État vide : message utile + action, jamais de chiffre inventé. */
export default function EmptyState({ icon: Icon, title, text, href, cta }: { icon: LucideIcon; title: string; text: string; href?: string; cta?: string }) {
  return (
    <div className="flex flex-col items-center rounded-2xl border border-dashed border-mist bg-paper/60 px-4 py-8 text-center">
      <span className="mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-electric/10 text-electric">
        <Icon size={24} />
      </span>
      <p className="font-display font-bold text-ink">{title}</p>
      <p className="mt-1 max-w-xs text-sm text-slate">{text}</p>
      {href && cta && (
        <Link href={href} className="mt-4 rounded-full bg-electric px-4 py-2 text-sm font-medium text-white transition hover:bg-electric/90 active:scale-95">
          {cta}
        </Link>
      )}
    </div>
  );
}
