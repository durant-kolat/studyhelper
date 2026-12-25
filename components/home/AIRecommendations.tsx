import Link from "next/link";
import { ArrowRight, Brain, Dumbbell, ListChecks, Sparkles } from "lucide-react";
import type { Insights } from "@/lib/dashboard-stats";
import EmptyState from "./EmptyState";

/**
 * Recommandations : matières à réviser calculées sur les VRAIS résultats (moyenne < 70 %), puis accès à l'assistant IA (Gemini)
 * pour un plan personnalisé, des exercices ciblés ou un quiz. L'IA passe par l'assistant existant : ses quotas Gratuit / Premium s'appliquent.
 */
export default function AIRecommendations({ insights }: { insights: Insights }) {
  const weak = insights.weak.slice(0, 3);
  return (
    <section aria-labelledby="reco-title" className="rounded-2xl border border-violet/20 bg-gradient-to-b from-violet/[0.06] to-white p-4 shadow-soft sm:p-5">
      <h2 id="reco-title" className="mb-1 flex items-center gap-2 font-display text-lg font-bold text-ink">
        <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-violet text-white"><Sparkles size={16} /></span> Recommandations IA
      </h2>
      <p className="mb-3 text-xs text-slate">Basées sur tes résultats réels.</p>

      {insights.total === 0 ? (
        <EmptyState icon={Brain} title="Pas encore de recommandation" text="Passe ton premier examen ou quiz : l'IA repère alors tes points faibles et te propose quoi réviser." href="/exams" cta="Passer un examen" />
      ) : (
        <ul className="space-y-2.5">
          {weak.map((w) => (
            <li key={w.subject} className="rounded-xl border border-mist bg-white p-3">
              <div className="flex items-center justify-between gap-2">
                <p className="truncate text-sm font-semibold text-ink">À réviser : {w.subject}</p>
                <span className="shrink-0 rounded-full bg-clay/10 px-2 py-0.5 text-xs font-bold text-clay">{w.average} %</span>
              </div>
              <p className="mt-0.5 text-xs text-slate">Moyenne sur {w.count} résultat{w.count > 1 ? "s" : ""}.</p>
              <div className="mt-2 flex flex-wrap gap-2">
                <Link href="/practice" className="inline-flex items-center gap-1 rounded-full bg-violet/10 px-3 py-1.5 text-xs font-semibold text-violet transition hover:bg-violet/20"><Dumbbell size={12} /> Exercices</Link>
                <Link href="/quizzes" className="inline-flex items-center gap-1 rounded-full bg-violet/10 px-3 py-1.5 text-xs font-semibold text-violet transition hover:bg-violet/20"><ListChecks size={12} /> Quiz</Link>
              </div>
            </li>
          ))}
          {weak.length === 0 && (
            <li className="rounded-xl border border-forest/30 bg-forest/5 p-3 text-sm text-ink">Tes moyennes sont solides. Tente un examen plus long ou plus difficile pour continuer à progresser.</li>
          )}
        </ul>
      )}

      <Link href="/assistant" className="mt-3 flex items-center justify-between gap-2 rounded-xl bg-violet px-4 py-3 text-sm font-bold text-white transition hover:bg-violet/90 active:scale-[0.98]">
        <span>Demander un plan de révision à l&apos;assistant</span>
        <ArrowRight size={16} />
      </Link>
    </section>
  );
}
