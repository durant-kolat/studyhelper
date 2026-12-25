"use client";

import { useEffect, useState } from "react";
import { BarChart3, BookOpen, Clock, ListChecks, TrendingDown, TrendingUp, Trophy } from "lucide-react";
import { formatDuration, type HomeStats } from "@/lib/home-stats";
import EmptyState from "./EmptyState";

function Ring({ value }: { value: number }) {
  // L'anneau se remplit à l'affichage (transition CSS, supprimée si l'utilisateur réduit les animations).
  const [ready, setReady] = useState(false);
  useEffect(() => {
    const id = requestAnimationFrame(() => setReady(true));
    return () => cancelAnimationFrame(id);
  }, []);
  const r = 34, c = 2 * Math.PI * r;
  return (
    <svg viewBox="0 0 80 80" className="h-20 w-20 -rotate-90" role="img" aria-label={`Taux de réussite : ${value} %`}>
      <circle cx="40" cy="40" r={r} fill="none" stroke="#E2E8F0" strokeWidth="8" />
      <circle cx="40" cy="40" r={r} fill="none" stroke={value >= 70 ? "#16A34A" : value >= 50 ? "#F5B51B" : "#DC2626"} strokeWidth="8" strokeLinecap="round" strokeDasharray={c} strokeDashoffset={ready ? c * (1 - value / 100) : c} className="transition-[stroke-dashoffset] duration-1000 ease-out motion-reduce:transition-none" />
    </svg>
  );
}

/** « Ma progression » : taux de réussite, cours, quiz, temps d'étude et activité des 7 derniers jours — données réelles ou état vide. */
export default function ProgressOverview({ stats, courseCount }: { stats: HomeStats; courseCount: number }) {
  const hasResults = stats.successRate !== null;
  const maxCount = Math.max(1, ...stats.week.map((d) => d.count));
  const tile = "rounded-2xl border border-mist bg-white p-4 shadow-soft";

  return (
    <section aria-labelledby="progress-title">
      <h2 id="progress-title" className="mb-3 font-display text-lg font-bold text-ink sm:text-xl">Ma progression</h2>
      <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
        <div className={`${tile} flex items-center gap-3`}>
          {hasResults ? <Ring value={stats.successRate as number} /> : <span className="flex h-20 w-20 items-center justify-center rounded-full bg-mist2 text-slate"><Trophy size={26} /></span>}
          <div className="min-w-0">
            <p className="text-xs text-slate">Taux de réussite</p>
            <p className="font-display text-2xl font-extrabold text-ink">{hasResults ? `${stats.successRate} %` : "—"}</p>
          </div>
        </div>
        <div className={tile}>
          <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-electric/10 text-electric"><BookOpen size={18} /></span>
          <p className="mt-2 text-xs text-slate">Cours suivis</p>
          <p className="font-display text-2xl font-extrabold text-ink">{courseCount}</p>
        </div>
        <div className={tile}>
          <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-forest/10 text-forest"><ListChecks size={18} /></span>
          <p className="mt-2 text-xs text-slate">Quiz réalisés</p>
          <p className="font-display text-2xl font-extrabold text-ink">{stats.quizCount}</p>
        </div>
        <div className={tile}>
          <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-gold/20 text-[#B7791F]"><Clock size={18} /></span>
          <p className="mt-2 text-xs text-slate">Temps d&apos;étude</p>
          <p className="font-display text-2xl font-extrabold text-ink">{stats.studyMinutesTotal > 0 ? formatDuration(stats.studyMinutesTotal) : "—"}</p>
          <p className="text-[11px] text-slate">{stats.studyMinutesTotal > 0 ? `dont ${formatDuration(stats.studyMinutesWeek)} cette semaine` : "Coche tes activités terminées dans le planning"}</p>
        </div>
      </div>

      <div className="mt-3 rounded-2xl border border-mist bg-white p-4 shadow-soft sm:mt-4 sm:p-5">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <p className="flex items-center gap-2 font-display font-bold text-ink"><BarChart3 size={18} className="text-electric" /> Cette semaine</p>
          {stats.weekDelta !== null && (
            <span className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-semibold ${stats.weekDelta >= 0 ? "bg-forest/10 text-forest" : "bg-clay/10 text-clay"}`}>
              {stats.weekDelta >= 0 ? <TrendingUp size={13} /> : <TrendingDown size={13} />}
              {stats.weekDelta >= 0 ? "+" : ""}{stats.weekDelta} pts vs semaine précédente
            </span>
          )}
        </div>
        {stats.weekActivity === 0 ? (
          <EmptyState icon={BarChart3} title="Pas encore d'activité cette semaine" text="Passe un quiz, un examen ou termine une activité du planning : ton graphique se remplit tout seul." href="/quizzes" cta="Faire un quiz" />
        ) : (
          <>
            <div className="flex h-32 items-end gap-2 sm:gap-3" role="img" aria-label={`Activité des 7 derniers jours : ${stats.weekActivity} au total`}>
              {stats.week.map((d, i) => (
                <div key={d.date} className="flex h-full flex-1 flex-col items-center justify-end gap-1">
                  <span className="text-[11px] font-semibold text-slate">{d.count > 0 ? d.count : ""}</span>
                  <div
                    className={`w-full origin-bottom animate-grow-y rounded-t-lg motion-reduce:animate-none ${d.isToday ? "bg-electric" : d.count > 0 ? "bg-electric/40" : "bg-mist2"}`}
                    style={{ height: `${Math.max(8, (d.count / maxCount) * 100)}%`, animationDelay: `${i * 70}ms` }}
                    title={`${d.label} : ${d.count} activité${d.count > 1 ? "s" : ""}`}
                  />
                  <span className={`text-[11px] capitalize ${d.isToday ? "font-bold text-electric" : "text-slate"}`}>{d.label}</span>
                </div>
              ))}
            </div>
            <p className="mt-3 text-xs text-slate">Activités = résultats d&apos;examens et de quiz + activités du planning terminées.{stats.weekAvg !== null && ` Moyenne de la semaine : ${stats.weekAvg} %.`}</p>
          </>
        )}
      </div>
    </section>
  );
}
