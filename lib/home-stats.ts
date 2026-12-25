// Statistiques de l'accueil : calculées UNIQUEMENT à partir des données réelles de l'élève (aucune valeur inventée).
// Logique PURE (sans dépendance) : testable, utilisée par les composants de components/home.

export type ResultRow = { subject: string; score_percent: number; taken_at: string; kind?: string | null };
export type StudyRow = { item_date: string; start_time: string; end_time: string | null; subject: string | null; is_exam: boolean | null; completed: boolean };
export type WeekDay = { date: string; label: string; count: number; minutes: number; isToday: boolean };
export type HomeStats = {
  successRate: number | null;
  examCount: number;
  quizCount: number;
  studyMinutesWeek: number;
  studyMinutesTotal: number;
  week: WeekDay[];
  weekAvg: number | null;
  prevWeekAvg: number | null;
  weekDelta: number | null;
  weekActivity: number;
};

const DAY_MS = 86_400_000;
const pad = (n: number) => String(n).padStart(2, "0");
/** AAAA-MM-JJ en heure LOCALE. */
export const localISO = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const toMin = (hhmm: string | null | undefined) => {
  const m = /^(\d{1,2}):(\d{2})/.exec(hhmm ?? "");
  return m ? Number(m[1]) * 60 + Number(m[2]) : null;
};
/** Durée d'une activité terminée (minutes) ; 0 si les heures sont absentes ou incohérentes. */
export function studyMinutes(row: Pick<StudyRow, "start_time" | "end_time">): number {
  const a = toMin(row.start_time), b = toMin(row.end_time);
  return a !== null && b !== null && b > a && b - a <= 12 * 60 ? b - a : 0;
}
const avg = (n: number[]) => (n.length ? Math.round(n.reduce((a, b) => a + b, 0) / n.length) : null);

export function formatDuration(totalMinutes: number): string {
  if (totalMinutes <= 0) return "0 min";
  const h = Math.floor(totalMinutes / 60), m = totalMinutes % 60;
  return h === 0 ? `${m} min` : m === 0 ? `${h} h` : `${h} h ${pad(m)}`;
}

export function computeHomeStats(results: ResultRow[], study: StudyRow[], now: Date = new Date(), lang = "fr"): HomeStats {
  const okResults = results.filter((r) => r && Number.isFinite(r.score_percent) && !Number.isNaN(Date.parse(r.taken_at)));
  // Un résultat sans « kind » (anciennes données) est compté comme examen.
  const quizCount = okResults.filter((r) => r.kind === "quiz").length;
  const examCount = okResults.length - quizCount;
  const done = study.filter((s) => s.completed && (s.subject || s.is_exam));

  const days: WeekDay[] = [];
  const fmt = (() => {
    try {
      return new Intl.DateTimeFormat(lang, { weekday: "short" });
    } catch {
      return new Intl.DateTimeFormat("fr", { weekday: "short" });
    }
  })();
  const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  for (let i = 6; i >= 0; i--) {
    const d = new Date(startOfToday.getTime() - i * DAY_MS);
    const iso = localISO(d);
    const count =
      okResults.filter((r) => localISO(new Date(r.taken_at)) === iso).length + done.filter((s) => s.item_date === iso).length;
    const minutes = done.filter((s) => s.item_date === iso).reduce((t, s) => t + studyMinutes(s), 0);
    days.push({ date: iso, label: fmt.format(d), count, minutes, isToday: i === 0 });
  }
  const weekStart = startOfToday.getTime() - 6 * DAY_MS;
  const prevStart = weekStart - 7 * DAY_MS;
  const inRange = (r: ResultRow, from: number, to: number) => {
    const t = new Date(r.taken_at);
    const local = new Date(t.getFullYear(), t.getMonth(), t.getDate()).getTime();
    return local >= from && local < to;
  };
  const weekAvg = avg(okResults.filter((r) => inRange(r, weekStart, startOfToday.getTime() + DAY_MS)).map((r) => r.score_percent));
  const prevWeekAvg = avg(okResults.filter((r) => inRange(r, prevStart, weekStart)).map((r) => r.score_percent));

  return {
    successRate: avg(okResults.map((r) => r.score_percent)),
    examCount,
    quizCount,
    studyMinutesWeek: days.reduce((t, d) => t + d.minutes, 0),
    studyMinutesTotal: done.reduce((t, s) => t + studyMinutes(s), 0),
    week: days,
    weekAvg,
    prevWeekAvg,
    weekDelta: weekAvg !== null && prevWeekAvg !== null ? weekAvg - prevWeekAvg : null,
    weekActivity: days.reduce((t, d) => t + d.count, 0),
  };
}
