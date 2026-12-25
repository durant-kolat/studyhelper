// Tests des statistiques de l'accueil. Lancer : npm run test:home
import assert from "node:assert/strict";
import { computeHomeStats, formatDuration, localISO, studyMinutes, type ResultRow, type StudyRow } from "../lib/home-stats";

const NOW = new Date(2026, 9, 21, 15, 0, 0); // mercredi 21 octobre 2026, 15 h LOCALE
const at = (daysAgo: number) => new Date(2026, 9, 21 - daysAgo, 10, 0, 0).toISOString();
const res = (score: number, daysAgo: number, kind?: string): ResultRow => ({ subject: "Maths", score_percent: score, taken_at: at(daysAgo), kind });
const st = (daysAgo: number, a: string, b: string, completed = true, subject: string | null = "Maths"): StudyRow => ({ item_date: localISO(new Date(2026, 9, 21 - daysAgo)), start_time: a, end_time: b, subject, is_exam: false, completed });

// 1) Nouvel utilisateur : aucune statistique fabriquée
const empty = computeHomeStats([], [], NOW);
assert.deepEqual([empty.successRate, empty.examCount, empty.quizCount, empty.studyMinutesTotal, empty.weekAvg, empty.weekDelta, empty.weekActivity], [null, 0, 0, 0, null, null, 0]);
assert.equal(empty.week.length, 7);
assert.equal(empty.week[6].isToday, true);
assert.equal(empty.week[6].date, "2026-10-21");

// 2) Taux de réussite, examens et quiz (sans « kind » = examen)
const s = computeHomeStats([res(60, 0, "exam"), res(80, 1, "quiz"), res(100, 3, "quiz"), res(40, 20)], [], NOW);
assert.equal(s.successRate, 70);
assert.equal(s.quizCount, 2);
assert.equal(s.examCount, 2);

// 3) Temps d'étude : seulement les activités TERMINÉES et cohérentes
assert.equal(studyMinutes({ start_time: "09:00", end_time: "10:30" }), 90);
assert.equal(studyMinutes({ start_time: "10:30", end_time: "09:00" }), 0, "fin avant début : ignoré");
assert.equal(studyMinutes({ start_time: "09:00", end_time: null }), 0);
assert.equal(studyMinutes({ start_time: "00:00", end_time: "23:59" }), 0, "plus de 12 h : ignoré");
const t = computeHomeStats([], [st(0, "09:00", "10:00"), st(2, "14:00", "15:30"), st(1, "08:00", "09:00", false), st(1, "12:00", "13:00", true, null), st(20, "09:00", "10:00")], NOW);
assert.equal(t.studyMinutesWeek, 150, "terminées de la semaine : 60 + 90");
assert.equal(t.studyMinutesTotal, 210, "terminées, toutes dates : 60 + 90 + 60");

// 4) Semaine : 7 jours finissant aujourd'hui, activités par jour ; delta vs semaine précédente
const w = computeHomeStats([res(80, 0), res(60, 2), res(50, 8), res(70, 10)], [st(0, "09:00", "10:00")], NOW);
assert.equal(w.week[6].count, 2, "1 résultat + 1 activité terminée aujourd'hui");
assert.equal(w.week[4].count, 1);
assert.equal(w.weekActivity, 3);
assert.equal(w.weekAvg, 70);
assert.equal(w.prevWeekAvg, 60);
assert.equal(w.weekDelta, 10);
assert.equal(computeHomeStats([res(80, 0)], [], NOW).weekDelta, null, "pas de semaine précédente : aucune comparaison inventée");

// 5) Données invalides ignorées ; formats
assert.equal(computeHomeStats([{ subject: "X", score_percent: NaN, taken_at: at(0) }, { subject: "Y", score_percent: 50, taken_at: "n'importe quoi" }], [], NOW).successRate, null);
assert.equal(formatDuration(0), "0 min");
assert.equal(formatDuration(45), "45 min");
assert.equal(formatDuration(120), "2 h");
assert.equal(formatDuration(135), "2 h 15");
assert.equal(computeHomeStats([], [], NOW, "langue-invalide-!!").week.length, 7, "langue invalide : jamais d'exception");

console.log("home-stats : tous les tests passent");
