"use client";

import Link from "next/link";
import { Award, Briefcase, FolderOpen, Library, Store, Target, Users, Wrench, type LucideIcon } from "lucide-react";
import { openToolsSheet } from "@/lib/floating-tools";

type Feature = { key: string; title: string; text: string; icon: LucideIcon; href?: string; tone: string };

const FEATURES: Feature[] = [
  { key: "groups", title: "Groupes", text: "Étudie à plusieurs.", icon: Users, href: "/groups", tone: "bg-electric/10 text-electric" },
  { key: "opportunities", title: "Opportunités", text: "Bourses, stages, concours.", icon: Target, href: "/opportunities", tone: "bg-gold/20 text-[#B7791F]" },
  { key: "activities", title: "Activités", text: "Défis et activités du moment.", icon: FolderOpen, href: "/activities", tone: "bg-forest/10 text-forest" },
  { key: "career", title: "Espace Carrière", text: "CV, lettres, entretiens.", icon: Briefcase, href: "/career", tone: "bg-royal/10 text-royal" },
  { key: "marketplace", title: "Marketplace", text: "Cours particuliers.", icon: Store, href: "/marketplace", tone: "bg-violet/10 text-violet" },
  { key: "library", title: "Bibliothèque", text: "Tes documents et ressources.", icon: Library, href: "/library", tone: "bg-electric/10 text-electric" },
  { key: "badges", title: "Progression & Badges", text: "Niveaux et récompenses.", icon: Award, href: "/badges", tone: "bg-gold/20 text-[#B7791F]" },
  { key: "tools", title: "Outils", text: "Calculatrice, horloge.", icon: Wrench, tone: "bg-mist2 text-ink" },
];

/** Autres modules : tous restent branchés sur leurs routes existantes ; « Outils » ouvre la feuille d'outils. */
export default function OtherFeatures() {
  const base = "group flex items-center gap-3 rounded-2xl border border-mist bg-white p-3.5 text-left shadow-soft transition duration-200 hover:-translate-y-0.5 hover:border-electric/30 hover:shadow-lift active:scale-[0.98] motion-reduce:transition-none";
  return (
    <section id="autres" aria-labelledby="other-title" className="scroll-mt-20">
      <h2 id="other-title" className="mb-3 font-display text-lg font-bold text-ink sm:text-xl">Autres fonctionnalités</h2>
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
        {FEATURES.map(({ key, title, text, icon: Icon, href, tone }) => {
          const inner = (
            <>
              <span className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${tone}`}><Icon size={19} /></span>
              <span className="min-w-0">
                <span className="block truncate text-sm font-semibold text-ink">{title}</span>
                <span className="block truncate text-xs text-slate">{text}</span>
              </span>
            </>
          );
          return href ? (
            <Link key={key} href={href} className={base}>{inner}</Link>
          ) : (
            <button key={key} type="button" onClick={openToolsSheet} className={base}>{inner}</button>
          );
        })}
      </div>
    </section>
  );
}
