"use client";

import Link from "next/link";
import { BookOpen, Home, LineChart, Settings, Wrench } from "lucide-react";
import { useI18n } from "@/lib/i18n/I18nProvider";
import type { DictKey } from "@/lib/i18n/dictionaries";
import { openToolsSheet } from "@/lib/floating-tools";

const ITEMS = [
  { key: "dashboard", href: "/dashboard", labelKey: "nav.dashboard", icon: Home },
  { key: "courses", href: "/courses", labelKey: "nav.courses", icon: BookOpen },
  { key: "progress", href: "/progress", labelKey: "nav.progress", icon: LineChart },
  { key: "tools", href: "", labelKey: "nav.tools", icon: Wrench },
  { key: "profile", href: "/profile", labelKey: "nav.settings", icon: Settings },
] as const;

/**
 * Navigation inférieure fixe (mobile, < 640 px) : Accueil, Mes cours, Progression, Outils, Paramètres. Les autres modules restent
 * accessibles par le menu ☰ de l'en-tête. La hauteur est exposée par --bottom-nav (globals.css) : le contenu et les outils flottants
 * s'en écartent, rien n'est masqué. Zones tactiles de 48 px minimum.
 */
export default function BottomNav({ active }: { active: string }) {
  const { t } = useI18n();
  return (
    <nav
      aria-label="Navigation rapide"
      className="fixed inset-x-0 bottom-0 z-40 border-t border-mist bg-white/95 backdrop-blur sm:hidden"
      style={{ paddingBottom: "env(safe-area-inset-bottom, 0px)" }}
    >
      <ul className="mx-auto flex h-[3.75rem] max-w-md items-stretch justify-around px-1">
        {ITEMS.map(({ key, href, labelKey, icon: Icon }) => {
          const isActive = key === active;
          const cls = `flex h-full w-full min-w-[3.5rem] flex-col items-center justify-center gap-0.5 rounded-xl text-[11px] font-medium transition-colors active:scale-95 ${
            isActive ? "text-electric" : "text-slate hover:text-ink"
          }`;
          const inner = (
            <>
              <span className={`flex h-7 w-12 items-center justify-center rounded-full transition-colors ${isActive ? "bg-electric/10" : ""}`}>
                <Icon size={20} strokeWidth={isActive ? 2.4 : 2} />
              </span>
              <span className="max-w-full truncate px-0.5">{t(labelKey as DictKey)}</span>
            </>
          );
          return (
            <li key={key} className="flex-1">
              {key === "tools" ? (
                <button type="button" onClick={openToolsSheet} className={cls}>
                  {inner}
                </button>
              ) : (
                <Link href={href} aria-current={isActive ? "page" : undefined} className={cls}>
                  {inner}
                </Link>
              )}
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
