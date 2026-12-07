import React, { useMemo } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  AlertTriangle,
  ArrowRight,
  BookOpen,
  CalendarDays,
  CheckCircle2,
  ClipboardList,
  Users,
} from 'lucide-react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { useSkillTrack } from '@/src/context/SkillTrackContext';
import { useTheme } from '@/src/context/ThemeContext';
import { StatusTag } from '@/src/components/ui/StatusTag';
import {
  calculateGlobalAttendanceRate,
  calculateTrainingAttendanceRate,
  computeActionAlerts,
  getSessionReservedEnrollments,
} from '@/src/utils/calculations';
import { formatDateRangeFR, formatPercent } from '@/src/utils/format';

const MONTH_LABELS: Record<string, string> = {
  '07': 'Juil.',
  '08': 'Août',
  '09': 'Sept.',
  '10': 'Oct.',
  '11': 'Nov.',
  '12': 'Déc.',
  '01': 'Janv.',
  '02': 'Févr.',
};

export const OverviewPage: React.FC = () => {
  const { db } = useSkillTrack();
  const { resolvedTheme } = useTheme();
  const navigate = useNavigate();

  const isDark = resolvedTheme === 'dark';
  const accentColor = isDark ? '#8989FF' : '#5B5BD6';
  const softIndigo = '#7777E5';
  const greenColor = isDark ? '#58A587' : '#43866C';
  const amberColor = isDark ? '#D59F62' : '#C28B4D';
  const blueColor = isDark ? '#739BC6' : '#5C83AD';
  const gridStroke = isDark ? 'rgba(240,240,250,0.08)' : 'rgba(26,26,46,0.08)';
  const axisTick = isDark ? '#A9ABC4' : '#5A5B75';

  // KPIs
  const activeTrainingsCount = useMemo(
    () => db.trainings.filter((t) => t.status === 'Active').length,
    [db.trainings]
  );

  const scheduledSessionsCount = useMemo(
    () =>
      db.sessions.filter((s) => s.status === 'Planifiée' || s.status === 'En cours')
        .length,
    [db.sessions]
  );

  const enrolledParticipantsCount = useMemo(() => {
    const ids = new Set(
      db.enrollments
        .filter((e) => e.status !== 'Annulée' && e.status !== "Sur liste d'attente")
        .map((e) => e.participantId)
    );
    return ids.size;
  }, [db.enrollments]);

  const completedTrainingsOrSessions = useMemo(
    () => ({
      trainings: db.trainings.filter((t) => t.status === 'Clôturée').length,
      sessions: db.sessions.filter((s) => s.status === 'Terminée').length,
    }),
    [db.sessions, db.trainings]
  );

  const globalAttendanceRate = useMemo(
    () => calculateGlobalAttendanceRate(db),
    [db]
  );

  // Chart 1: Participants par mois (basé sur sessions non annulées)
  const participantsByMonth = useMemo(() => {
    const order = ['2026-07', '2026-08', '2026-09', '2026-10', '2026-11', '2026-12', '2027-01'];
    return order.map((ym) => {
      const monthSessions = db.sessions.filter(
        (s) => s.startDate.startsWith(ym) && s.status !== 'Annulée'
      );
      const sesIds = new Set(monthSessions.map((s) => s.id));
      const count = db.enrollments.filter(
        (e) =>
          sesIds.has(e.sessionId) &&
          e.status !== 'Annulée' &&
          e.status !== "Sur liste d'attente"
      ).length;
      const m = ym.slice(5, 7);
      return {
        month: `${MONTH_LABELS[m] ?? m} ${ym.slice(2, 4)}`,
        participants: count,
      };
    });
  }, [db.enrollments, db.sessions]);

  // Chart 2: Répartition des formations par statut
  const trainingsByStatus = useMemo(() => {
    const statuses = [
      { name: 'Active', color: greenColor },
      { name: 'Planifiée', color: blueColor },
      { name: 'Clôturée', color: accentColor },
      { name: 'Archivée', color: '#8E90A8' },
    ];
    return statuses
      .map((st) => ({
        name: st.name,
        value: db.trainings.filter((t) => t.status === st.name).length,
        color: st.color,
      }))
      .filter((item) => item.value > 0);
  }, [accentColor, blueColor, db.trainings, greenColor]);

  // Chart 3: Participation par programme
  const participationByTraining = useMemo(() => {
    return db.trainings
      .filter((t) => t.status !== 'Archivée')
      .map((t) => {
        const rate = calculateTrainingAttendanceRate(db, t.id);
        const enrolled = new Set(
          db.enrollments
            .filter(
              (e) =>
                e.trainingId === t.id &&
                e.status !== 'Annulée' &&
                e.status !== "Sur liste d'attente"
            )
            .map((e) => e.participantId)
        ).size;
        return {
          name: t.code,
          title: t.title,
          taux: rate ?? 0,
          inscrits: enrolled,
        };
      })
      .filter((x) => x.inscrits > 0)
      .slice(0, 7);
  }, [db]);

  // Chart 4: Évolution des formations/sessions réalisées (cumul)
  const completedEvolution = useMemo(() => {
    const months = ['2026-07', '2026-08', '2026-09', '2026-10', '2026-11', '2026-12'];
    let cumulative = 0;
    return months.map((ym) => {
      const done = db.sessions.filter(
        (s) => s.status === 'Terminée' && s.endDate.startsWith(ym)
      ).length;
      cumulative += done;
      const m = ym.slice(5, 7);
      return {
        month: MONTH_LABELS[m] ?? m,
        realisees: done,
        cumul: cumulative,
      };
    });
  }, [db.sessions]);

  // Upcoming & Ongoing Sessions
  const upcomingSessions = useMemo(() => {
    return db.sessions
      .filter((s) => s.status === 'En cours' || s.status === 'Planifiée')
      .sort((a, b) => a.startDate.localeCompare(b.startDate))
      .slice(0, 6);
  }, [db.sessions]);

  // Actionable alerts
  const actionAlerts = useMemo(() => computeActionAlerts(db), [db]);

  const trainingsMap = useMemo(
    () => new Map(db.trainings.map((t) => [t.id, t])),
    [db.trainings]
  );
  const trainersMap = useMemo(
    () => new Map(db.trainers.map((t) => [t.id, t])),
    [db.trainers]
  );

  return (
    <div className="space-y-4">
      {/* Page Header */}
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-[#1A1A2E] dark:text-[#F0F0FA] tracking-tight">
            Vue d'ensemble
          </h1>
          <p className="text-[13px] text-[#5A5B75] dark:text-[#A9ABC4] mt-0.5">
            Gérez vos formations et suivez la participation ainsi que les résultats.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Link
            to="/presences"
            className="px-3.5 py-2 text-[13px] font-medium rounded-[6px] border border-[#1A1A2E]/15 dark:border-white/15 bg-white dark:bg-[#292943] text-[#1A1A2E] dark:text-[#F0F0FA] hover:bg-[#F7F7FC] dark:hover:bg-white/10 transition-colors"
          >
            Prendre les présences
          </Link>
          <Link
            to="/sessions?action=new"
            className="px-3.5 py-2 text-[13px] font-medium rounded-[6px] bg-[#5B5BD6] dark:bg-[#8989FF] text-white dark:text-[#19192D] hover:bg-[#4A4AC2] dark:hover:bg-[#9C9CFF] transition-colors"
          >
            Planifier une session
          </Link>
        </div>
      </div>

      {/* KPI Strip (5 calculated metrics) */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
        <Link
          to="/formations"
          className="group bg-white dark:bg-[#292943] border border-[#1A1A2E]/10 dark:border-white/10 rounded-[6px] p-3.5 shadow-[0_1px_2px_rgba(26,26,46,0.03)] hover:border-[#5B5BD6]/45 dark:hover:border-[#8989FF]/45 transition-colors"
        >
          <div className="flex items-center justify-between gap-2 text-[13px] font-medium text-[#5A5B75] dark:text-[#A9ABC4]">
            <span>Formations actives</span>
            <span className="w-7 h-7 rounded-[6px] bg-[#5B5BD6]/10 dark:bg-[#8989FF]/15 flex items-center justify-center shrink-0">
              <BookOpen className="w-4 h-4 text-[#5B5BD6] dark:text-[#8989FF]" />
            </span>
          </div>
          <div className="mt-1.5 text-2xl font-bold text-[#1A1A2E] dark:text-[#F0F0FA] tabular-nums">
            {activeTrainingsCount}
          </div>
          <div className="mt-1 text-xs text-[#5A5B75] dark:text-[#A9ABC4] tabular-nums">
            sur {db.trainings.length} programmes au catalogue
          </div>
        </Link>

        <Link
          to="/sessions"
          className="group bg-white dark:bg-[#292943] border border-[#1A1A2E]/10 dark:border-white/10 rounded-[6px] p-3.5 shadow-[0_1px_2px_rgba(26,26,46,0.03)] hover:border-[#5B5BD6]/45 dark:hover:border-[#8989FF]/45 transition-colors"
        >
          <div className="flex items-center justify-between gap-2 text-[13px] font-medium text-[#5A5B75] dark:text-[#A9ABC4]">
            <span>Sessions programmées</span>
            <span className="w-7 h-7 rounded-[6px] bg-[#5C83AD]/12 flex items-center justify-center shrink-0">
              <CalendarDays className="w-4 h-4 text-[#5C83AD]" />
            </span>
          </div>
          <div className="mt-1.5 text-2xl font-bold text-[#1A1A2E] dark:text-[#F0F0FA] tabular-nums">
            {scheduledSessionsCount}
          </div>
          <div className="mt-1 text-xs text-[#5A5B75] dark:text-[#A9ABC4] tabular-nums">
            {db.sessions.filter((s) => s.status === 'En cours').length} en cours actuellement
          </div>
        </Link>

        <Link
          to="/participants"
          className="group bg-white dark:bg-[#292943] border border-[#1A1A2E]/10 dark:border-white/10 rounded-[6px] p-3.5 shadow-[0_1px_2px_rgba(26,26,46,0.03)] hover:border-[#5B5BD6]/45 dark:hover:border-[#8989FF]/45 transition-colors"
        >
          <div className="flex items-center justify-between gap-2 text-[13px] font-medium text-[#5A5B75] dark:text-[#A9ABC4]">
            <span>Participants inscrits</span>
            <span className="w-7 h-7 rounded-[6px] bg-[#7777E5]/12 flex items-center justify-center shrink-0">
              <Users className="w-4 h-4 text-[#7777E5]" />
            </span>
          </div>
          <div className="mt-1.5 text-2xl font-bold text-[#1A1A2E] dark:text-[#F0F0FA] tabular-nums">
            {enrolledParticipantsCount}
          </div>
          <div className="mt-1 text-xs text-[#5A5B75] dark:text-[#A9ABC4] tabular-nums">
            {db.enrollments.filter((e) => e.status === "Sur liste d'attente").length} en liste d'attente
          </div>
        </Link>

        <Link
          to="/resultats"
          className="group bg-white dark:bg-[#292943] border border-[#1A1A2E]/10 dark:border-white/10 rounded-[6px] p-3.5 shadow-[0_1px_2px_rgba(26,26,46,0.03)] hover:border-[#5B5BD6]/45 dark:hover:border-[#8989FF]/45 transition-colors"
        >
          <div className="flex items-center justify-between gap-2 text-[13px] font-medium text-[#5A5B75] dark:text-[#A9ABC4]">
            <span>Sessions terminées</span>
            <span className="w-7 h-7 rounded-[6px] bg-[#43866C]/12 flex items-center justify-center shrink-0">
              <CheckCircle2 className="w-4 h-4 text-[#43866C]" />
            </span>
          </div>
          <div className="mt-1.5 text-2xl font-bold text-[#1A1A2E] dark:text-[#F0F0FA] tabular-nums">
            {completedTrainingsOrSessions.sessions}
          </div>
          <div className="mt-1 text-xs text-[#5A5B75] dark:text-[#A9ABC4] tabular-nums">
            {completedTrainingsOrSessions.trainings} programme(s) clôturé(s)
          </div>
        </Link>

        <Link
          to="/presences"
          className="group bg-white dark:bg-[#292943] border border-[#1A1A2E]/10 dark:border-white/10 rounded-[6px] p-3.5 shadow-[0_1px_2px_rgba(26,26,46,0.03)] hover:border-[#5B5BD6]/45 dark:hover:border-[#8989FF]/45 transition-colors"
        >
          <div className="flex items-center justify-between gap-2 text-[13px] font-medium text-[#5A5B75] dark:text-[#A9ABC4]">
            <span>Taux de participation</span>
            <span className="w-7 h-7 rounded-[6px] bg-[#C28B4D]/12 flex items-center justify-center shrink-0">
              <ClipboardList className="w-4 h-4 text-[#C28B4D]" />
            </span>
          </div>
          <div className="mt-1.5 text-2xl font-bold text-[#1A1A2E] dark:text-[#F0F0FA] tabular-nums">
            {formatPercent(globalAttendanceRate)}
          </div>
          <div className="mt-1 text-xs text-[#5A5B75] dark:text-[#A9ABC4]">
            Hors sessions annulées
          </div>
        </Link>
      </div>

      {/* Main Operational Split: Next Sessions + Action Items */}
      <div className="grid grid-cols-1 xl:grid-cols-3 gap-3.5 items-stretch">
        {/* Prochaines sessions (2 cols) */}
        <section className="xl:col-span-2 bg-white dark:bg-[#292943] border border-[#1A1A2E]/10 dark:border-white/10 rounded-[6px] shadow-[0_1px_2px_rgba(26,26,46,0.03)] flex flex-col">
          <div className="flex items-center justify-between px-4 py-3 border-b border-[#1A1A2E]/10 dark:border-white/10">
            <div>
              <h2 className="text-[15px] font-semibold text-[#1A1A2E] dark:text-[#F0F0FA]">
                Prochaines sessions & sessions en cours
              </h2>
              <p className="text-xs text-[#5A5B75] dark:text-[#A9ABC4]">
                Suivi opérationnel des cohortes planifiées et actives
              </p>
            </div>
            <Link
              to="/sessions"
              className="inline-flex items-center gap-1 text-[13px] font-medium text-[#5B5BD6] dark:text-[#8989FF] hover:underline"
            >
              <span>Voir tout</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>

          <div className="overflow-x-auto flex-1">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-[#1A1A2E]/8 dark:border-white/8 text-xs font-semibold text-[#5A5B75] dark:text-[#A9ABC4] bg-[#F7F7FC] dark:bg-[#22223A]">
                  <th className="py-2.5 px-3.5">Formation / Session</th>
                  <th className="py-2.5 px-3">Date & Heure</th>
                  <th className="py-2.5 px-3">Formateur</th>
                  <th className="py-2.5 px-3">Lieu</th>
                  <th className="py-2.5 px-3 text-right">Inscrits</th>
                  <th className="py-2.5 px-3.5">Statut</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#1A1A2E]/8 dark:divide-white/8 text-[13px]">
                {upcomingSessions.map((ses) => {
                  const training = trainingsMap.get(ses.trainingId);
                  const trainer = trainersMap.get(ses.trainerId);
                  const enrolled = getSessionReservedEnrollments(
                    db.enrollments,
                    ses.id
                  ).length;

                  return (
                    <tr
                      key={ses.id}
                      onClick={() => navigate(`/sessions/${ses.id}`)}
                      className="hover:bg-[#F7F7FC] dark:hover:bg-white/5 cursor-pointer transition-colors"
                    >
                      <td className="py-2.5 px-3.5">
                        <div className="font-medium text-[#1A1A2E] dark:text-[#F0F0FA] truncate max-w-[230px]">
                          {training?.title ?? ses.name}
                        </div>
                        <div className="text-[11px] text-[#5A5B75] dark:text-[#A9ABC4] font-mono-tabular">
                          {ses.code}
                        </div>
                      </td>
                      <td className="py-2.5 px-3 whitespace-nowrap">
                        <div className="text-[#1A1A2E] dark:text-[#F0F0FA] tabular-nums">
                          {formatDateRangeFR(ses.startDate, ses.endDate)}
                        </div>
                        <div className="text-[11px] text-[#5A5B75] dark:text-[#A9ABC4] font-mono-tabular">
                          {ses.scheduleTime}
                        </div>
                      </td>
                      <td className="py-2.5 px-3 whitespace-nowrap text-[#1A1A2E] dark:text-[#F0F0FA]">
                        {trainer?.fullName ?? '—'}
                      </td>
                      <td className="py-2.5 px-3 text-[#5A5B75] dark:text-[#A9ABC4] truncate max-w-[160px]">
                        {ses.location}
                      </td>
                      <td className="py-2.5 px-3 text-right font-mono-tabular whitespace-nowrap">
                        <span className="font-semibold text-[#1A1A2E] dark:text-[#F0F0FA]">
                          {enrolled}
                        </span>
                        <span className="text-[#5A5B75] dark:text-[#A9ABC4]">
                          /{ses.maxCapacity}
                        </span>
                      </td>
                      <td className="py-2.5 px-3.5">
                        <StatusTag status={ses.status} compact />
                      </td>
                    </tr>
                  );
                })}
                {upcomingSessions.length === 0 && (
                  <tr>
                    <td
                      colSpan={6}
                      className="py-8 text-center text-xs text-[#5A5B75] dark:text-[#A9ABC4]"
                    >
                      Aucune session à venir programmée.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </section>

        {/* Actions à suivre (1 col) */}
        <section className="bg-white dark:bg-[#292943] border border-[#1A1A2E]/10 dark:border-white/10 rounded-[6px] shadow-[0_1px_2px_rgba(26,26,46,0.03)] flex flex-col">
          <div className="flex items-center justify-between px-4 py-3 border-b border-[#1A1A2E]/10 dark:border-white/10">
            <div>
              <h2 className="text-[15px] font-semibold text-[#1A1A2E] dark:text-[#F0F0FA]">
                Actions à suivre
              </h2>
              <p className="text-xs text-[#5A5B75] dark:text-[#A9ABC4]">
                Anomalies, présences et validations en attente
              </p>
            </div>
            <span className="px-2 py-0.5 text-xs font-semibold rounded-[4px] bg-[#E7E7FA] dark:bg-[#8989FF]/20 text-[#5B5BD6] dark:text-[#8989FF] tabular-nums">
              {actionAlerts.length}
            </span>
          </div>

          <div className="divide-y divide-[#1A1A2E]/8 dark:divide-white/8 overflow-y-auto max-h-[360px] flex-1">
            {actionAlerts.length === 0 ? (
              <div className="p-6 text-center text-xs text-[#5A5B75] dark:text-[#A9ABC4]">
                Toutes les présences et évaluations sont à jour.
              </div>
            ) : (
              actionAlerts.map((alert) => (
                <button
                  key={alert.id}
                  type="button"
                  onClick={() => navigate(alert.linkTo)}
                  className="w-full px-4 py-3 text-left hover:bg-[#F7F7FC] dark:hover:bg-white/5 transition-colors flex items-start gap-2.5"
                >
                  <AlertTriangle
                    className={`w-4 h-4 shrink-0 mt-0.5 ${
                      alert.severity === 'danger'
                        ? 'text-[#B85E65]'
                        : alert.severity === 'warning'
                        ? 'text-[#C28B4D]'
                        : 'text-[#5C83AD]'
                    }`}
                  />
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[13px] font-semibold text-[#1A1A2E] dark:text-[#F0F0FA]">
                        {alert.title}
                      </span>
                      <span className="text-[11px] font-medium text-[#5A5B75] dark:text-[#A9ABC4]">
                        {alert.category}
                      </span>
                    </div>
                    <p className="text-xs text-[#5A5B75] dark:text-[#A9ABC4] truncate mt-0.5">
                      {alert.detail}
                    </p>
                  </div>
                </button>
              ))
            )}
          </div>
        </section>
      </div>

      {/* 4 Visualizations Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-3.5">
        {/* 1. Nombre de participants par mois */}
        <section className="bg-white dark:bg-[#292943] border border-[#1A1A2E]/10 dark:border-white/10 rounded-[6px] shadow-[0_1px_2px_rgba(26,26,46,0.03)] p-4">
          <div className="mb-3">
            <h3 className="text-[15px] font-semibold text-[#1A1A2E] dark:text-[#F0F0FA]">
              Participants inscrits par mois
            </h3>
            <p className="text-xs text-[#5A5B75] dark:text-[#A9ABC4]">
              Volume mensuel d’inscriptions confirmées et en attente
            </p>
          </div>
          <div className="h-56 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={participantsByMonth}>
                <CartesianGrid strokeDasharray="3 3" stroke={gridStroke} vertical={false} />
                <XAxis
                  dataKey="month"
                  tick={{ fontSize: 11, fill: axisTick }}
                  axisLine={{ stroke: gridStroke }}
                  tickLine={false}
                />
                <YAxis
                  allowDecimals={false}
                  tick={{ fontSize: 11, fill: axisTick }}
                  axisLine={false}
                  tickLine={false}
                />
                <Tooltip
                  contentStyle={{
                    backgroundColor: isDark ? '#22223A' : '#FFFFFF',
                    borderColor: gridStroke,
                    borderRadius: 6,
                    fontSize: 12,
                  }}
                />
                <Bar dataKey="participants" name="Participants" fill={accentColor} radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </section>

        {/* 2. Répartition des formations par statut */}
        <section className="bg-white dark:bg-[#292943] border border-[#1A1A2E]/10 dark:border-white/10 rounded-[6px] shadow-[0_1px_2px_rgba(26,26,46,0.03)] p-4">
          <div className="mb-3">
            <h3 className="text-[15px] font-semibold text-[#1A1A2E] dark:text-[#F0F0FA]">
              Répartition des formations par statut
            </h3>
            <p className="text-xs text-[#5A5B75] dark:text-[#A9ABC4]">
              État actuel du catalogue de programmes
            </p>
          </div>
          <div className="h-56 w-full flex flex-col sm:flex-row items-center gap-4">
            <div className="w-full sm:w-1/2 h-44 sm:h-full">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={trainingsByStatus}
                    dataKey="value"
                    nameKey="name"
                    innerRadius={48}
                    outerRadius={74}
                    paddingAngle={2}
                  >
                    {trainingsByStatus.map((entry) => (
                      <Cell key={entry.name} fill={entry.color} />
                    ))}
                  </Pie>
                  <Tooltip
                    contentStyle={{
                      backgroundColor: isDark ? '#22223A' : '#FFFFFF',
                      borderColor: gridStroke,
                      borderRadius: 6,
                      fontSize: 12,
                    }}
                  />
                </PieChart>
              </ResponsiveContainer>
            </div>
            <div className="w-full sm:w-1/2 space-y-2">
              {trainingsByStatus.map((item) => (
                <div
                  key={item.name}
                  className="flex items-center justify-between text-xs px-2.5 py-1.5 rounded-[4px] bg-[#F7F7FC] dark:bg-[#22223A]"
                >
                  <div className="flex items-center gap-2">
                    <span
                      className="w-2.5 h-2.5 rounded-[2px] shrink-0"
                      style={{ backgroundColor: item.color }}
                    />
                    <span className="text-[#1A1A2E] dark:text-[#F0F0FA] font-medium">
                      {item.name}
                    </span>
                  </div>
                  <span className="font-mono-tabular font-semibold text-[#1A1A2E] dark:text-[#F0F0FA]">
                    {item.value}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* 3. Participation par programme */}
        <section className="bg-white dark:bg-[#292943] border border-[#1A1A2E]/10 dark:border-white/10 rounded-[6px] shadow-[0_1px_2px_rgba(26,26,46,0.03)] p-4">
          <div className="mb-3">
            <h3 className="text-[15px] font-semibold text-[#1A1A2E] dark:text-[#F0F0FA]">
              Taux de participation par programme (%)
            </h3>
            <p className="text-xs text-[#5A5B75] dark:text-[#A9ABC4]">
              Présence effective mesurée sur les sessions réalisées
            </p>
          </div>
          <div className="h-56 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={participationByTraining} layout="vertical" margin={{ left: 10 }}>
                <CartesianGrid strokeDasharray="3 3" stroke={gridStroke} horizontal={false} />
                <XAxis
                  type="number"
                  domain={[0, 100]}
                  tick={{ fontSize: 11, fill: axisTick }}
                  axisLine={{ stroke: gridStroke }}
                  tickLine={false}
                />
                <YAxis
                  type="category"
                  dataKey="name"
                  width={88}
                  tick={{ fontSize: 11, fill: axisTick }}
                  axisLine={false}
                  tickLine={false}
                />
                <Tooltip
                  formatter={(value) => [`${value ?? 0} %`, 'Présence']}
                  labelFormatter={(label) => {
                    const match = participationByTraining.find((p) => p.name === label);
                    return match ? match.title : String(label);
                  }}
                  contentStyle={{
                    backgroundColor: isDark ? '#22223A' : '#FFFFFF',
                    borderColor: gridStroke,
                    borderRadius: 6,
                    fontSize: 12,
                  }}
                />
                <Bar dataKey="taux" name="Taux (%)" fill={softIndigo} radius={[0, 4, 4, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </section>

        {/* 4. Évolution des formations réalisées */}
        <section className="bg-white dark:bg-[#292943] border border-[#1A1A2E]/10 dark:border-white/10 rounded-[6px] shadow-[0_1px_2px_rgba(26,26,46,0.03)] p-4">
          <div className="mb-3">
            <h3 className="text-[15px] font-semibold text-[#1A1A2E] dark:text-[#F0F0FA]">
              Évolution des sessions réalisées
            </h3>
            <p className="text-xs text-[#5A5B75] dark:text-[#A9ABC4]">
              Progression cumulée des cohortes terminées sur le semestre
            </p>
          </div>
          <div className="h-56 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={completedEvolution}>
                <CartesianGrid strokeDasharray="3 3" stroke={gridStroke} vertical={false} />
                <XAxis
                  dataKey="month"
                  tick={{ fontSize: 11, fill: axisTick }}
                  axisLine={{ stroke: gridStroke }}
                  tickLine={false}
                />
                <YAxis
                  allowDecimals={false}
                  tick={{ fontSize: 11, fill: axisTick }}
                  axisLine={false}
                  tickLine={false}
                />
                <Tooltip
                  contentStyle={{
                    backgroundColor: isDark ? '#22223A' : '#FFFFFF',
                    borderColor: gridStroke,
                    borderRadius: 6,
                    fontSize: 12,
                  }}
                />
                <Area
                  type="monotone"
                  dataKey="cumul"
                  name="Sessions cumulées"
                  stroke={greenColor}
                  fill={amberColor}
                  fillOpacity={0.14}
                  strokeWidth={2}
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </section>
      </div>
    </div>
  );
};
