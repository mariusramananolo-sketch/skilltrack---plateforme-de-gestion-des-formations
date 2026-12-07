import React, { useMemo, useState } from 'react';
import { Download, Printer } from 'lucide-react';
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
  calculateParticipantAttendanceRate,
  calculateSessionAttendanceRate,
  calculateTrainingAttendanceRate,
  getSessionReservedEnrollments,
  getTrainingAvgEvaluationScore,
  getTrainingParticipantCount,
} from '@/src/utils/calculations';
import { downloadCSV, triggerPrintPDF } from '@/src/utils/export';
import { formatDateRangeFR } from '@/src/utils/format';

type ReportType =
  | 'training'
  | 'session'
  | 'attendance'
  | 'participant'
  | 'trainer'
  | 'evaluation'
  | 'skills';

const REPORT_LABELS: Record<ReportType, string> = {
  training: 'Rapport par formation',
  session: 'Rapport par session',
  attendance: 'Rapport de participation',
  participant: 'Rapport par participant',
  trainer: 'Rapport par formateur',
  evaluation: 'Rapport d’évaluation',
  skills: 'Rapport de compétences acquises',
};

export const ReportsPage: React.FC = () => {
  const { db, notify } = useSkillTrack();
  const { resolvedTheme } = useTheme();
  const isDark = resolvedTheme === 'dark';

  const [reportType, setReportType] = useState<ReportType>('training');
  const [startDate, setStartDate] = useState('2026-07-01');
  const [endDate, setEndDate] = useState('2027-02-28');
  const [trainingFilter, setTrainingFilter] = useState('all');
  const [trainerFilter, setTrainerFilter] = useState('all');
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState('all');

  const categories = useMemo(
    () => Array.from(new Set(db.trainings.map((t) => t.category))).sort(),
    [db.trainings]
  );

  const filteredSessions = useMemo(() => {
    return db.sessions.filter((s) => {
      if (startDate && s.endDate < startDate) return false;
      if (endDate && s.startDate > endDate) return false;
      if (trainingFilter !== 'all' && s.trainingId !== trainingFilter) return false;
      if (trainerFilter !== 'all' && s.trainerId !== trainerFilter) return false;
      if (statusFilter !== 'all' && s.status !== statusFilter) return false;
      const tr = db.trainings.find((t) => t.id === s.trainingId);
      if (categoryFilter !== 'all' && tr?.category !== categoryFilter) return false;
      return true;
    });
  }, [
    categoryFilter,
    db.sessions,
    db.trainings,
    endDate,
    startDate,
    statusFilter,
    trainerFilter,
    trainingFilter,
  ]);

  const reportData = useMemo(() => {
    if (reportType === 'training') {
      const rows = db.trainings
        .filter((t) => {
          if (trainingFilter !== 'all' && t.id !== trainingFilter) return false;
          if (categoryFilter !== 'all' && t.category !== categoryFilter) return false;
          if (statusFilter !== 'all' && t.status !== statusFilter) return false;
          return true;
        })
        .map((t) => {
          const sesCount = filteredSessions.filter((s) => s.trainingId === t.id).length;
          const partCount = getTrainingParticipantCount(db.enrollments, t.id);
          const attRate = calculateTrainingAttendanceRate(db, t.id);
          const evalAvg = getTrainingAvgEvaluationScore(db.evaluations, t.id);
          return {
            cells: [
              t.code,
              t.title,
              t.category,
              sesCount,
              partCount,
              attRate !== null ? `${attRate} %` : '—',
              evalAvg !== null ? `${evalAvg} %` : '—',
              t.status,
            ],
            chartLabel: t.code,
            chartValue: attRate ?? 0,
          };
        });
      return {
        headers: [
          'Code',
          'Formation',
          'Catégorie',
          'Sessions',
          'Participants',
          'Taux présence',
          'Score moyen',
          'Statut',
        ],
        rows,
        chartMetricLabel: 'Taux de présence (%)',
      };
    }

    if (reportType === 'session' || reportType === 'attendance') {
      const rows = filteredSessions.map((s) => {
        const tr = db.trainings.find((t) => t.id === s.trainingId);
        const trainer = db.trainers.find((x) => x.id === s.trainerId);
        const occ = getSessionReservedEnrollments(db.enrollments, s.id).length;
        const attRate = calculateSessionAttendanceRate(db, s.id);
        return {
          cells: [
            s.code,
            tr?.title ?? s.name,
            formatDateRangeFR(s.startDate, s.endDate),
            trainer?.fullName ?? '—',
            `${occ}/${s.maxCapacity}`,
            attRate !== null ? `${attRate} %` : '—',
            s.status,
          ],
          chartLabel: s.code,
          chartValue: reportType === 'attendance' ? attRate ?? 0 : occ,
        };
      });
      return {
        headers: [
          'Code',
          'Formation',
          'Période',
          'Formateur',
          'Remplissage',
          'Taux présence',
          'Statut',
        ],
        rows,
        chartMetricLabel:
          reportType === 'attendance' ? 'Taux présence (%)' : 'Participants inscrits',
      };
    }

    if (reportType === 'participant') {
      const rows = db.participants.slice(0, 30).map((p) => {
        const enrCount = db.enrollments.filter(
          (e) => e.participantId === p.id && e.status !== 'Annulée'
        ).length;
        const att = calculateParticipantAttendanceRate(db, p.id);
        const evals = db.evaluations.filter((e) => e.participantId === p.id);
        const avg =
          evals.length > 0
            ? Math.round(evals.reduce((s, e) => s + e.totalScore, 0) / evals.length)
            : null;
        return {
          cells: [
            p.code,
            p.fullName,
            p.organization,
            p.location,
            enrCount,
            att !== null ? `${att} %` : '—',
            avg !== null ? `${avg} %` : '—',
          ],
          chartLabel: p.code,
          chartValue: att ?? 0,
        };
      });
      return {
        headers: [
          'Code',
          'Participant',
          'Organisation',
          'Ville',
          'Inscriptions',
          'Présence',
          'Score moyen',
        ],
        rows,
        chartMetricLabel: 'Présence (%)',
      };
    }

    if (reportType === 'trainer') {
      const rows = db.trainers
        .filter((tr) => trainerFilter === 'all' || tr.id === trainerFilter)
        .map((tr) => {
          const trainerSessions = filteredSessions.filter(
            (s) => s.trainerId === tr.id
          );
          const done = trainerSessions.filter((s) => s.status === 'Terminée').length;
          const sesIds = new Set(trainerSessions.map((s) => s.id));
          const evals = db.evaluations.filter((e) => sesIds.has(e.sessionId));
          const avg =
            evals.length > 0
              ? Math.round(evals.reduce((s, e) => s + e.totalScore, 0) / evals.length)
              : null;
          return {
            cells: [
              tr.code,
              tr.fullName,
              tr.specialties.join(', '),
              trainerSessions.length,
              done,
              avg !== null ? `${avg} %` : '—',
              tr.status,
            ],
            chartLabel: tr.fullName.split(' ')[0],
            chartValue: trainerSessions.length,
          };
        });
      return {
        headers: [
          'Code',
          'Formateur',
          'Spécialités',
          'Sessions période',
          'Terminées',
          'Score moyen',
          'Statut',
        ],
        rows,
        chartMetricLabel: 'Nombre de sessions',
      };
    }

    if (reportType === 'evaluation') {
      const sesIds = new Set(filteredSessions.map((s) => s.id));
      const rows = db.evaluations
        .filter((ev) => sesIds.has(ev.sessionId))
        .map((ev) => {
          const p = db.participants.find((x) => x.id === ev.participantId);
          const tr = db.trainings.find((t) => t.id === ev.trainingId);
          return {
            cells: [
              ev.date,
              p?.fullName ?? ev.participantId,
              tr?.title ?? ev.trainingId,
              ev.type,
              `${ev.totalScore} %`,
              ev.comments || '—',
            ],
            chartLabel: p ? p.fullName.split(' ')[0] : ev.id,
            chartValue: ev.totalScore,
          };
        });
      return {
        headers: [
          'Date',
          'Participant',
          'Formation',
          'Type',
          'Score calculé',
          'Observations',
        ],
        rows,
        chartMetricLabel: 'Score (%)',
      };
    }

    // skills
    const rows = db.participantSkills.map((ps) => {
      const p = db.participants.find((x) => x.id === ps.participantId);
      const sk = db.skills.find((x) => x.id === ps.skillId);
      const gain = ps.currentLevel - ps.initialLevel;
      return {
        cells: [
          p?.fullName ?? ps.participantId,
          sk?.name ?? ps.skillId,
          `${ps.initialLevel}/5`,
          `${ps.currentLevel}/5`,
          `${ps.targetLevel}/5`,
          gain >= 0 ? `+${gain}` : String(gain),
          ps.evaluatedAt,
        ],
        chartLabel: sk?.name.slice(0, 12) ?? ps.skillId,
        chartValue: ps.currentLevel,
      };
    });
    return {
      headers: [
        'Participant',
        'Compétence',
        'Initial',
        'Actuel',
        'Cible',
        'Progression',
        'Date',
      ],
      rows,
      chartMetricLabel: 'Niveau actuel (/5)',
    };
  }, [
    categoryFilter,
    db,
    filteredSessions,
    reportType,
    statusFilter,
    trainerFilter,
    trainingFilter,
  ]);

  const chartData = useMemo(
    () =>
      reportData.rows.slice(0, 12).map((r) => ({
        name: r.chartLabel,
        value: r.chartValue,
      })),
    [reportData.rows]
  );

  const handleExportCSV = () => {
    downloadCSV(
      `skilltrack-rapport-${reportType}.csv`,
      reportData.headers,
      reportData.rows.map((r) => r.cells)
    );
    notify('Rapport CSV exporté', 'success', REPORT_LABELS[reportType]);
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3 no-print">
        <div>
          <h1 className="text-xl font-bold text-[#1A1A2E] dark:text-[#F0F0FA]">
            Rapports de formation
          </h1>
          <p className="text-xs text-[#5A5B75] dark:text-[#A9ABC4] mt-0.5">
            Génération d’aperçus analytiques calculés en direct et export CSV / PDF imprimable
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={handleExportCSV}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium rounded-[6px] border border-[#1A1A2E]/15 dark:border-white/15 bg-white dark:bg-[#292943] hover:bg-[#F7F7FC] dark:hover:bg-white/10"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Export CSV</span>
          </button>
          <button
            type="button"
            onClick={() => triggerPrintPDF()}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium rounded-[6px] bg-[#5B5BD6] dark:bg-[#8989FF] text-white dark:text-[#19192D]"
          >
            <Printer className="w-3.5 h-3.5" />
            <span>Exporter / Imprimer PDF</span>
          </button>
        </div>
      </div>

      {/* Report Type Selector */}
      <div className="flex flex-wrap gap-1.5 no-print">
        {(Object.keys(REPORT_LABELS) as ReportType[]).map((key) => (
          <button
            key={key}
            type="button"
            onClick={() => setReportType(key)}
            className={`px-3 py-1.5 text-xs font-medium rounded-[6px] border transition-colors ${
              reportType === key
                ? 'bg-[#5B5BD6] dark:bg-[#8989FF] text-white dark:text-[#19192D] border-[#5B5BD6]'
                : 'bg-white dark:bg-[#292943] border-[#1A1A2E]/12 dark:border-white/12 text-[#1A1A2E] dark:text-[#F0F0FA]'
            }`}
          >
            {REPORT_LABELS[key]}
          </button>
        ))}
      </div>

      {/* Filters */}
      <div className="bg-white dark:bg-[#292943] border border-[#1A1A2E]/10 dark:border-white/10 rounded-[6px] p-3 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-2.5 text-xs no-print">
        <div>
          <label className="block text-[11px] text-[#5A5B75] dark:text-[#A9ABC4] mb-1">
            Début période
          </label>
          <input
            type="date"
            value={startDate}
            onChange={(e) => setStartDate(e.target.value)}
            className="w-full px-2.5 py-1.5 rounded-[4px] bg-[#F7F7FC] dark:bg-[#19192D] border border-[#1A1A2E]/12 dark:border-white/12"
          />
        </div>
        <div>
          <label className="block text-[11px] text-[#5A5B75] dark:text-[#A9ABC4] mb-1">
            Fin période
          </label>
          <input
            type="date"
            value={endDate}
            onChange={(e) => setEndDate(e.target.value)}
            className="w-full px-2.5 py-1.5 rounded-[4px] bg-[#F7F7FC] dark:bg-[#19192D] border border-[#1A1A2E]/12 dark:border-white/12"
          />
        </div>
        <div>
          <label className="block text-[11px] text-[#5A5B75] dark:text-[#A9ABC4] mb-1">
            Formation
          </label>
          <select
            value={trainingFilter}
            onChange={(e) => setTrainingFilter(e.target.value)}
            className="w-full px-2.5 py-1.5 rounded-[4px] bg-[#F7F7FC] dark:bg-[#19192D] border border-[#1A1A2E]/12 dark:border-white/12"
          >
            <option value="all">Toutes</option>
            {db.trainings.map((t) => (
              <option key={t.id} value={t.id}>
                {t.code} — {t.title}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label className="block text-[11px] text-[#5A5B75] dark:text-[#A9ABC4] mb-1">
            Formateur
          </label>
          <select
            value={trainerFilter}
            onChange={(e) => setTrainerFilter(e.target.value)}
            className="w-full px-2.5 py-1.5 rounded-[4px] bg-[#F7F7FC] dark:bg-[#19192D] border border-[#1A1A2E]/12 dark:border-white/12"
          >
            <option value="all">Tous</option>
            {db.trainers.map((tr) => (
              <option key={tr.id} value={tr.id}>
                {tr.fullName}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label className="block text-[11px] text-[#5A5B75] dark:text-[#A9ABC4] mb-1">
            Catégorie
          </label>
          <select
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
            className="w-full px-2.5 py-1.5 rounded-[4px] bg-[#F7F7FC] dark:bg-[#19192D] border border-[#1A1A2E]/12 dark:border-white/12"
          >
            <option value="all">Toutes</option>
            {categories.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label className="block text-[11px] text-[#5A5B75] dark:text-[#A9ABC4] mb-1">
            Statut
          </label>
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="w-full px-2.5 py-1.5 rounded-[4px] bg-[#F7F7FC] dark:bg-[#19192D] border border-[#1A1A2E]/12 dark:border-white/12"
          >
            <option value="all">Tous</option>
            <option value="Active">Active</option>
            <option value="Planifiée">Planifiée</option>
            <option value="En cours">En cours</option>
            <option value="Terminée">Terminée</option>
          </select>
        </div>
      </div>

      {/* Printable Preview Container */}
      <div className="print-container space-y-4">
        <div className="bg-white dark:bg-[#292943] border border-[#1A1A2E]/10 dark:border-white/10 rounded-[6px] p-4">
          <div className="flex items-center justify-between mb-3">
            <div>
              <h2 className="text-sm font-semibold">{REPORT_LABELS[reportType]}</h2>
              <p className="text-[11px] text-[#5A5B75] dark:text-[#A9ABC4]">
                {reportData.rows.length} ligne(s) calculée(s) · Période {startDate} au {endDate}
              </p>
            </div>
          </div>
          <div className="h-52 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={chartData}>
                <CartesianGrid
                  strokeDasharray="3 3"
                  stroke={isDark ? 'rgba(240,240,250,0.08)' : 'rgba(26,26,46,0.08)'}
                  vertical={false}
                />
                <XAxis dataKey="name" tick={{ fontSize: 11 }} />
                <YAxis tick={{ fontSize: 11 }} />
                <Tooltip />
                <Bar
                  dataKey="value"
                  name={reportData.chartMetricLabel}
                  fill={isDark ? '#8989FF' : '#5B5BD6'}
                  radius={[4, 4, 0, 0]}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="bg-white dark:bg-[#292943] border border-[#1A1A2E]/10 dark:border-white/10 rounded-[6px] overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-[#1A1A2E]/10 dark:border-white/10 bg-[#F7F7FC] dark:bg-[#22223A] text-[11px] font-semibold text-[#5A5B75] dark:text-[#A9ABC4]">
                  {reportData.headers.map((h) => (
                    <th key={h} className="py-2.5 px-3.5 whitespace-nowrap">
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-[#1A1A2E]/8 dark:divide-white/8">
                {reportData.rows.map((row, idx) => (
                  <tr key={idx} className="hover:bg-[#F7F7FC] dark:hover:bg-white/5">
                    {row.cells.map((cell, cIdx) => (
                      <td key={cIdx} className="py-2.5 px-3.5 tabular-nums">
                        {cell}
                      </td>
                    ))}
                  </tr>
                ))}
                {reportData.rows.length === 0 && (
                  <tr>
                    <td
                      colSpan={reportData.headers.length}
                      className="py-8 text-center text-[#5A5B75]"
                    >
                      Aucune donnée pour ces filtres.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
};
