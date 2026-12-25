"use client";

import { useEffect, useState } from "react";
import { Calculator, Clock, X } from "lucide-react";
import { onToolsSheetRequest, requestToolOpen, type ToolId } from "@/lib/floating-tools";
import { useI18n } from "@/lib/i18n/I18nProvider";
import type { DictKey } from "@/lib/i18n/dictionaries";

const TOOLS: { id: ToolId; label: string; hint: string; icon: typeof Calculator }[] = [
  { id: "calculator", label: "Calculatrice", hint: "Calcul simple et scientifique", icon: Calculator },
  { id: "clock", label: "Horloge", hint: "Heure, minuteur et chronomètre", icon: Clock },
];

/** Feuille « Outils » (ouverte depuis la barre latérale ou la navigation mobile) : lance la calculatrice ou l'horloge flottantes. */
export default function ToolsSheet() {
  const { t } = useI18n();
  const [open, setOpen] = useState(false);

  useEffect(() => onToolsSheetRequest(() => setOpen(true)), []);
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  if (!open) return null;
  return (
    <div className="fixed inset-0 z-[70] flex items-end justify-center sm:items-center" role="dialog" aria-modal="true" aria-label={t("nav.tools" as DictKey)}>
      <button type="button" aria-label="Fermer" onClick={() => setOpen(false)} className="absolute inset-0 bg-ink/50 backdrop-blur-[2px]" />
      <div className="relative w-full max-w-md animate-fade-up rounded-t-3xl bg-white p-5 shadow-lift sm:rounded-3xl motion-reduce:animate-none" style={{ paddingBottom: "calc(1.25rem + env(safe-area-inset-bottom, 0px))" }}>
        <div className="mb-4 flex items-center justify-between">
          <p className="font-display text-lg font-bold text-ink">{t("nav.tools" as DictKey)}</p>
          <button type="button" onClick={() => setOpen(false)} aria-label="Fermer" className="rounded-full p-2 text-slate hover:bg-mist2">
            <X size={18} />
          </button>
        </div>
        <div className="grid gap-3 sm:grid-cols-2">
          {TOOLS.map(({ id, label, hint, icon: Icon }) => (
            <button
              key={id}
              type="button"
              onClick={() => {
                setOpen(false);
                requestToolOpen(id);
              }}
              className="flex items-center gap-3 rounded-2xl border border-mist bg-paper p-4 text-left transition hover:-translate-y-0.5 hover:border-electric/40 hover:shadow-soft active:scale-[0.98]"
            >
              <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-electric/10 text-electric">
                <Icon size={22} />
              </span>
              <span>
                <span className="block font-medium text-ink">{label}</span>
                <span className="block text-xs text-slate">{hint}</span>
              </span>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
