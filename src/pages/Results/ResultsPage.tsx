import React, { useMemo } from 'react';
import { Link } from 'react-router-dom';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { useSkillTrack } from '@/src/context/SkillTrackContext';
import { useTheme } from '@/src/context/ThemeContext';
import {
  calculateTrainingAttendanceRate,
  computeBeforeAfterComparisons,
  getTrainingAvgEvaluationScore,
  getTrainingParticipantCount,
} from '@/src/utils/calculations';
import { formatPercent } from '@/src/utils/format';

export const ResultsPage: React.FC = () => {
  const { db } = useSkillTrack();
  const { resolvedTheme } = useTheme();
  const isDark = resolvedTheme === 'dark';

  const comparisons = useMemo(
    () => computeBeforeAfterComparisons(db.evaluations),
    [db.evaluations]
  );

  const avgProgression = useMemo(() => {
    if (comparisons.length === 0) return null;
    const total = comparisons.reduce((sum, c) => sum + c.delta, 0);
    return Math.round(total / comparisons.length);
  }, [comparisons]);

  const targetReachedRate = useMemo(() => {
    if (db.participantSkills.length === 0) return null;
    const reached = db.participantSkills.filter(
      (ps) => ps.currentLevel >= ps.targetLevel
    ).length;
    return Math.round((reached / db.participantSkills.length) * 100);
  }, [db.participantSkills]);

  const trainingSummaries = useMemo(() => {
    return db.trainings
      .filter((t) => t.status !== 'Archivée')
      .map((t) => {
        const attendance = calculateTrainingAttendanceRate(db, t.id);
        const avgEval = getTrainingAvgEvaluationScore(db.evaluations, t.id);
        const participants = getTrainingParticipantCount(db.enrollments, t.id);
        const pairs = comparisons.filter((c) => c.trainingId === t.id);
        const delta =
          pairs.length > 0
            ? Math.round(pairs.reduce((s, p) => s + p.delta, 0) / pairs.length)
            : null;
        return {
          id: t.id,
          code: t.code,
          title: t.title,
          participants,
          attendance,
          avgEval,
          delta,
        };
      });
  }, [comparisons, db]);

  const chartData = trainingSummaries
    .filter((s) => s.avgEval !== null)
    .map((s) => ({
      name: s.code,
      'Score évaluation': s.avgEval ?? 0,
      'Taux présence': s.attendance ?? 0,
    }));

  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-xl font-bold text-[#1A1A2E] dark:text-[#F0F0FA]">
          Résultats pédagogiques
        </h1>
        <p className="text-xs text-[#5A5B75] dark:text-[#A9ABC4] mt-0.5">
          Synthèse calculée des évaluations, de l’assiduité et de l’atteinte des objectifs de compétences
        </p>
      </div>

      {/* KPIs */}
      <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
        <div className="bg-white dark:bg-[#292943] border border-[#1A1A2E]/10 dark:border-white/10 rounded-[6px] p-4">
          <div className="text-xs text-[#5A5B75] dark:text-[#A9ABC4]">
            Évaluations enregistrées
          </div>
          <div className="text-2xl font-bold mt-1.5 tabular-nums">
            {db.evaluations.length}
          </div>
        </div>
        <div className="bg-white dark:bg-[#292943] border border-[#1A1A2E]/10 dark:border-white/10 rounded-[6px] p-4">
          <div className="text-xs text-[#5A5B75] dark:text-[#A9ABC4]">
            Gain moyen (avant/après)
          </div>
          <div className="text-2xl font-bold mt-1.5 tabular-nums text-[#43866C]">
            {avgProgression !== null ? `+${avgProgression} pts` : '—'}
          </div>
        </div>
        <div className="bg-white dark:bg-[#292943] border border-[#1A1A2E]/10 dark:border-white/10 rounded-[6px] p-4">
          <div className="text-xs text-[#5A5B75] dark:text-[#A9ABC4]">
            Objectifs compétences atteints
          </div>
          <div className="text-2xl font-bold mt-1.5 tabular-nums text-[#5B5BD6] dark:text-[#8989FF]">
            {formatPercent(targetReachedRate)}
          </div>
        </div>
        <div className="bg-white dark:bg-[#292943] border border-[#1A1A2E]/10 dark:border-white/10 rounded-[6px] p-4">
          <div className="text-xs text-[#5A5B75] dark:text-[#A9ABC4]">
            Parcours complétés
          </div>
          <div className="text-2xl font-bold mt-1.5 tabular-nums">
            {db.enrollments.filter((e) => e.status === 'Terminée').length}
          </div>
        </div>
      </div>

      {/* Chart */}
      <div className="bg-white dark:bg-[#292943] border border-[#1A1A2E]/10 dark:border-white/10 rounded-[6px] p-4">
        <h2 className="text-sm font-semibold mb-3">
          Comparatif assiduité et score moyen par programme (%)
        </h2>
        <div className="h-64 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={chartData}>
              <CartesianGrid
                strokeDasharray="3 3"
                stroke={isDark ? 'rgba(240,240,250,0.08)' : 'rgba(26,26,46,0.08)'}
                vertical={false}
              />
              <XAxis dataKey="name" tick={{ fontSize: 11 }} />
              <YAxis domain={[0, 100]} tick={{ fontSize: 11 }} />
              <Tooltip />
              <Bar
                dataKey="Score évaluation"
                fill={isDark ? '#8989FF' : '#5B5BD6'}
                radius={[4, 4, 0, 0]}
              />
              <Bar dataKey="Taux présence" fill="#43866C" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Table */}
      <div className="bg-white dark:bg-[#292943] border border-[#1A1A2E]/10 dark:border-white/10 rounded-[6px] overflow-hidden">
        <table className="w-full text-left border-collapse text-xs">
          <thead>
            <tr className="border-b border-[#1A1A2E]/10 dark:border-white/10 bg-[#F7F7FC] dark:bg-[#22223A] text-[11px] font-semibold text-[#5A5B75] dark:text-[#A9ABC4]">
              <th className="py-2.5 px-4">Formation</th>
              <th className="py-2.5 px-3 text-right">Participants</th>
              <th className="py-2.5 px-3 text-right">Taux de présence</th>
              <th className="py-2.5 px-3 text-right">Score moyen</th>
              <th className="py-2.5 px-4 text-right">Gain avant/après</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#1A1A2E]/8 dark:divide-white/8">
            {trainingSummaries.map((row) => (
              <tr key={row.id} className="hover:bg-[#F7F7FC] dark:hover:bg-white/5">
                <td className="py-2.5 px-4">
                  <Link
                    to={`/formations/${row.id}`}
                    className="font-semibold text-[#5B5BD6] dark:text-[#8989FF] hover:underline"
                  >
                    {row.title}
                  </Link>
                  <div className="text-[11px] font-mono-tabular text-[#5A5B75] dark:text-[#A9ABC4]">
                    {row.code}
                  </div>
                </td>
                <td className="py-2.5 px-3 text-right font-mono-tabular">
                  {row.participants}
                </td>
                <td className="py-2.5 px-3 text-right font-mono-tabular">
                  {formatPercent(row.attendance)}
                </td>
                <td className="py-2.5 px-3 text-right font-mono-tabular font-semibold">
                  {formatPercent(row.avgEval)}
                </td>
                <td className="py-2.5 px-4 text-right font-mono-tabular font-semibold text-[#43866C]">
                  {row.delta !== null ? `+${row.delta} pts` : '—'}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};
