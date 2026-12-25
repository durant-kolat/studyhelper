"use client";

import Link from "next/link";
import { Bell, GraduationCap, LogOut, Menu, Sparkles } from "lucide-react";
import { levelFromXp } from "@/lib/badges";
import Avatar from "./Avatar";
import { useI18n } from "@/lib/i18n/I18nProvider";

export default function Header({
  title,
  onLogout,
  onMenu,
  xp = 0,
  avatarUrl = null,
  userName = null,
  pendingToday = 0,
}: {
  title: string;
  onLogout?: () => void;
  onMenu?: () => void;
  xp?: number;
  avatarUrl?: string | null;
  userName?: string | null;
  /** Nombre d'activités du planning d'aujourd'hui non terminées (donnée réelle) : le point de la cloche n'apparaît que s'il est > 0. */
  pendingToday?: number;
}) {
  const { t } = useI18n();
  return (
    <header className="sticky top-0 z-30 flex items-center justify-between gap-2 border-b border-mist bg-white/85 px-4 py-3 backdrop-blur sm:px-8 sm:py-4">
      <div className="flex min-w-0 items-center gap-2">
        {onMenu && (
          <button
            type="button"
            aria-label={t("nav.openMenu")}
            onClick={onMenu}
            className="-ml-2 flex h-11 w-11 items-center justify-center rounded-full text-ink transition hover:bg-mist2 active:scale-95 sm:hidden"
          >
            <Menu size={22} />
          </button>
        )}
        <Link href="/dashboard" aria-label="Study Helper" className="flex shrink-0 sm:hidden">
          <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-gradient-to-br from-electric to-violet">
            <GraduationCap size={17} className="text-white" />
          </span>
        </Link>
        <h1 className="truncate font-display text-lg font-bold text-ink sm:text-xl">{title}</h1>
      </div>
      <div className="flex shrink-0 items-center gap-1 sm:gap-3">
        <Link
          href="/badges"
          className="flex items-center gap-1 whitespace-nowrap rounded-full bg-gold/20 px-2.5 py-1 text-xs font-semibold text-ink transition hover:bg-gold/35"
        >
          <Sparkles size={12} className="text-gold" />
          {t("common.level")} {levelFromXp(xp)}
        </Link>
        <Link
          href="/schedule"
          aria-label={pendingToday > 0 ? `${pendingToday} activité${pendingToday > 1 ? "s" : ""} à faire aujourd'hui` : "Planning"}
          title={pendingToday > 0 ? `${pendingToday} activité${pendingToday > 1 ? "s" : ""} à faire aujourd'hui` : "Planning"}
          className="relative flex h-10 w-10 items-center justify-center rounded-full text-slate transition hover:bg-mist2 hover:text-ink active:scale-95"
        >
          <Bell size={19} />
          {pendingToday > 0 && (
            <span className="absolute right-1 top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-electric px-1 text-[10px] font-bold text-white">
              {pendingToday > 9 ? "9+" : pendingToday}
            </span>
          )}
        </Link>
        <Link href="/profile" aria-label={t("nav.profile")} className="rounded-full ring-2 ring-transparent transition hover:ring-electric/30">
          <Avatar src={avatarUrl} name={userName} size={34} />
        </Link>
        {onLogout && (
          <button aria-label={t("common.logout")} onClick={onLogout} className="hidden h-10 w-10 items-center justify-center rounded-full text-slate transition hover:bg-mist2 hover:text-ink sm:flex">
            <LogOut size={18} />
          </button>
        )}
      </div>
    </header>
  );
}
