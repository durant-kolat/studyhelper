"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useI18n } from "@/lib/i18n/I18nProvider";
import type { DictKey } from "@/lib/i18n/dictionaries";
import {
  Dumbbell,
  Home,
  BookOpen,
  FileClock,
  Trophy,
  CalendarDays,
  LineChart,
  Users,
  Bot,
  Library,
  Calculator,
  Settings,
  GraduationCap,
  Briefcase,
  PartyPopper,
  ShieldCheck,
  LayoutDashboard,
  BadgeCheck,
  Award,
  Store,
  ChevronsLeft,
  ChevronsRight,
} from "lucide-react";
import { openToolsSheet } from "@/lib/floating-tools";

export const navItems: { key: string; href: string; label: string; labelKey: DictKey; icon: typeof Home }[] = [
  { key: "dashboard", href: "/dashboard", label: "Accueil", labelKey: "nav.dashboard" as DictKey, icon: Home },
  { key: "courses", href: "/courses", label: "Mes cours", labelKey: "nav.courses" as DictKey, icon: BookOpen },
  { key: "exams", href: "/exams", label: "Examens", labelKey: "nav.exams" as DictKey, icon: FileClock },
  { key: "quizzes", href: "/quizzes", label: "Quiz", labelKey: "nav.quizzes" as DictKey, icon: Trophy },
  {
    key: "schedule",
    href: "/schedule",
    label: "Planning", labelKey: "nav.schedule" as DictKey,
    icon: CalendarDays,
  },
  {
    key: "progress",
    href: "/progress",
    label: "Progression", labelKey: "nav.progress" as DictKey,
    icon: LineChart,
  },
  { key: "groups", href: "/groups", label: "Groupes", labelKey: "nav.groups" as DictKey, icon: Users },
  {
    key: "opportunities",
    href: "/opportunities",
    label: "Opportunités", labelKey: "nav.opportunities" as DictKey,
    icon: Briefcase,
  },
  {
    key: "activities",
    href: "/activities",
    label: "Activités", labelKey: "nav.activities" as DictKey,
    icon: PartyPopper,
  },
  { key: "assistant", href: "/assistant", label: "Assistant", labelKey: "nav.assistant" as DictKey, icon: Bot },
  { key: "practice", href: "/practice", label: "Pratique", labelKey: "nav.practice" as DictKey, icon: Dumbbell },
  { key: "career", href: "/career", label: "Espace Carrière", labelKey: "nav.career" as DictKey, icon: BadgeCheck },
  { key: "marketplace", href: "/marketplace", label: "Marketplace", labelKey: "nav.marketplace" as DictKey, icon: Store },
  { key: "badges", href: "/badges", label: "Progression & Badges", labelKey: "nav.badges" as DictKey, icon: Award },
  { key: "library", href: "/library", label: "Bibliothèque", labelKey: "nav.library" as DictKey, icon: Library },
  { key: "tools", href: "#outils", label: "Outils", labelKey: "nav.tools" as DictKey, icon: Calculator },
];

const COLLAPSE_KEY = "sh-sidebar-collapsed";

/** Barre latérale (≥ 640 px) : repliable (préférence mémorisée sur l'appareil), état actif net, info-bulles quand elle est réduite. */
export default function Sidebar({
  active,
  canModerate = false,
  isAdmin = false,
}: {
  active: string;
  canModerate?: boolean;
  isAdmin?: boolean;
}) {
  const { t } = useI18n();
  const [collapsed, setCollapsed] = useState(false);

  useEffect(() => {
    try {
      setCollapsed(window.localStorage.getItem(COLLAPSE_KEY) === "1");
    } catch {
      /* stockage indisponible : menu déplié */
    }
  }, []);

  function toggle() {
    setCollapsed((c) => {
      try {
        window.localStorage.setItem(COLLAPSE_KEY, c ? "0" : "1");
      } catch {
        /* sans gravité */
      }
      return !c;
    });
  }

  const row = (isActive: boolean) =>
    `group flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-all duration-200 ${collapsed ? "justify-center" : ""} ${
      isActive ? "bg-electric text-white shadow-lg shadow-electric/30" : "text-paper/70 hover:bg-white/10 hover:text-white"
    }`;
  const label = (text: string) => (collapsed ? <span className="sr-only">{text}</span> : <span className="truncate">{text}</span>);

  return (
    <aside
      className={`sticky top-0 hidden h-screen shrink-0 flex-col bg-ink py-5 transition-[width] duration-300 sm:flex ${collapsed ? "w-[4.75rem] px-2.5" : "w-64 px-4"}`}
      aria-label="Navigation principale"
    >
      <div className={`mb-6 flex items-center ${collapsed ? "justify-center" : "justify-between px-1"}`}>
        <Link href="/dashboard" className="flex items-center gap-2.5" aria-label="Study Helper">
          <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-electric to-violet shadow-lg shadow-electric/30">
            <GraduationCap size={20} className="text-white" />
          </span>
          {!collapsed && <span className="font-display text-lg font-bold text-white">Study Helper</span>}
        </Link>
        {!collapsed && (
          <button type="button" onClick={toggle} aria-label="Réduire le menu" title="Réduire le menu" className="rounded-lg p-1.5 text-paper/60 hover:bg-white/10 hover:text-white">
            <ChevronsLeft size={18} />
          </button>
        )}
      </div>
      {collapsed && (
        <button type="button" onClick={toggle} aria-label="Déployer le menu" title="Déployer le menu" className="mx-auto mb-3 rounded-lg p-1.5 text-paper/60 hover:bg-white/10 hover:text-white">
          <ChevronsRight size={18} />
        </button>
      )}

      <nav className="flex flex-1 flex-col gap-1 overflow-y-auto overflow-x-hidden pr-0.5">
        {navItems.map(({ key, href, labelKey, icon: Icon }) => {
          const isActive = key === active;
          const text = t(labelKey);
          if (key === "tools") {
            // « Outils » n'a pas de page : il ouvre la feuille d'outils (calculatrice, horloge).
            return (
              <button key={key} type="button" onClick={openToolsSheet} title={collapsed ? text : undefined} className={row(false)}>
                <Icon size={18} className="shrink-0" />
                {label(text)}
              </button>
            );
          }
          return (
            <Link key={key} href={href} title={collapsed ? text : undefined} aria-current={isActive ? "page" : undefined} className={row(isActive)}>
              <Icon size={18} className="shrink-0" />
              {label(text)}
            </Link>
          );
        })}

        {canModerate && (
          <Link
            href="/admin/moderation"
            title={collapsed ? t("nav.moderation") : undefined}
            className={`mt-2 flex items-center gap-3 rounded-xl border border-gold/30 px-3 py-2.5 text-sm transition-colors ${collapsed ? "justify-center" : ""} ${active === "moderation" ? "bg-gold/20 text-gold" : "text-gold/80 hover:bg-gold/10"}`}
          >
            <ShieldCheck size={18} className="shrink-0" />
            {label(t("nav.moderation"))}
          </Link>
        )}
        {isAdmin && (
          <Link
            href="/admin"
            title={collapsed ? t("nav.admin") : undefined}
            className={`flex items-center gap-3 rounded-xl border border-gold/30 px-3 py-2.5 text-sm transition-colors ${collapsed ? "justify-center" : ""} ${active === "admin" ? "bg-gold/20 text-gold" : "text-gold/80 hover:bg-gold/10"}`}
          >
            <LayoutDashboard size={18} className="shrink-0" />
            {label(t("nav.admin"))}
          </Link>
        )}
      </nav>

      <Link href="/profile" title={collapsed ? t("nav.settings") : undefined} aria-current={active === "profile" ? "page" : undefined} className={`mt-3 ${row(active === "profile")}`}>
        <Settings size={18} className="shrink-0" />
        {label(t("nav.settings"))}
      </Link>
    </aside>
  );
}
