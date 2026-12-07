import React, { useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  BookOpen,
  CalendarDays,
  CheckCircle2,
  FileText,
  Target,
  Users,
} from 'lucide-react';
import { useSkillTrack } from '@/src/context/SkillTrackContext';
import { StatusTag } from '@/src/components/ui/StatusTag';
import {
  calculateTrainingAttendanceRate,
  computeBeforeAfterComparisons,
  getSessionReservedEnrollments,
  getTrainingAvgEvaluationScore,
} from '@/src/utils/calculations';
import {
  formatDateFR,
  formatDateRangeFR,
  formatMGA,
  formatPercent,
} from '@/src/utils/format';

type TabKey =
  | 'presentation'
  | 'objectives'
  | 'sessions'
  | 'participants'
  | 'materials'
  | 'results';

export const TrainingDetailPage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { db, updateTraining } = useSkillTrack();
  const [activeTab, setActiveTab] = useState<TabKey>('presentation');

  const training = db.trainings.find((t) => t.id === id);

  const trainer = useMemo(
    () => db.trainers.find((tr) => tr.id === training?.leadTrainerId),
    [db.trainers, training?.leadTrainerId]
  );

  const relatedSessions = useMemo(
    () =>
      db.sessions
        .filter((s) => s.trainingId === id)
        .sort((a, b) => b.startDate.localeCompare(a.startDate)),
    [db.sessions, id]
  );

  const relatedEnrollments = useMemo(
    () =>
      db.enrollments.filter(
        (e) => e.trainingId === id && e.status !== 'Annulée'
      ),
    [db.enrollments, id]
  );

  const relatedParticipants = useMemo(() => {
    const map = new Map(db.participants.map((p) => [p.id, p]));
    const seen = new Set<string>();
    const list: Array<{ participantId: string; name: string; org: string; sessionId: string; status: string }> = [];
    for (const enr of relatedEnrollments) {
      if (seen.has(enr.participantId)) continue;
      const p = map.get(enr.participantId);
      if (p) {
        seen.add(p.id);
        list.push({
          participantId: p.id,
          name: p.fullName,
          org: p.organization,
          sessionId: enr.sessionId,
          status: enr.status,
        });
      }
    }
    return list;
  }, [db.participants, relatedEnrollments]);

  const relatedDocuments = useMemo(
    () => db.documents.filter((d) => d.trainingId === id),
    [db.documents, id]
  );

  const relatedSkills = useMemo(
    () =>
      db.skills.filter(
        (s) => training?.skillIds.includes(s.id) || s.trainingIds.includes(id ?? '')
      ),
    [db.skills, id, training?.skillIds]
  );

  const attendanceRate = useMemo(
    () => (id ? calculateTrainingAttendanceRate(db, id) : null),
    [db, id]
  );

  const avgEvalScore = useMemo(
    () => (id ? getTrainingAvgEvaluationScore(db.evaluations, id) : null),
    [db.evaluations, id]
  );

  const beforeAfter = useMemo(
    () =>
      computeBeforeAfterComparisons(db.evaluations).filter(
        (c) => c.trainingId === id
      ),
    [db.evaluations, id]
  );

  if (!training) {
    return (
      <div className="bg-white dark:bg-[#292943] border border-[#1A1A2E]/10 dark:border-white/10 rounded-[6px] p-8 text-center">
        <p className="text-sm font-semibold text-[#1A1A2E] dark:text-[#F0F0FA]">
          Formation introuvable
        </p>
        <Link
          to="/formations"
          className="inline-block mt-3 text-xs text-[#5B5BD6] dark:text-[#8989FF] hover:underline"
        >
          Retour à la liste des formations
        </Link>
      </div>
    );
  }

  const tabs: Array<{ key: TabKey; label: string }> = [
    { key: 'presentation', label: 'Présentation' },
    { key: 'objectives', label: 'Objectifs pédagogiques' },
    { key: 'sessions', label: `Sessions (${relatedSessions.length})` },
    { key: 'participants', label: `Participants (${relatedParticipants.length})` },
    { key: 'materials', label: `Supports (${relatedDocuments.length})` },
    { key: 'results', label: 'Résultats' },
  ];

  return (
    <div className="space-y-4">
      {/* Header */}
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <Link
            to="/formations"
            className="inline-flex items-center gap-1 text-xs text-[#5A5B75] dark:text-[#A9ABC4] hover:text-[#5B5BD6] dark:hover:text-[#8989FF] mb-2"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Retour aux formations</span>
          </Link>
          <div className="flex flex-wrap items-center gap-2.5">
            <h1 className="text-xl font-bold text-[#1A1A2E] dark:text-[#F0F0FA]">
              {training.title}
            </h1>
            <StatusTag status={training.status} />
          </div>
          <div className="flex flex-wrap items-center gap-2 text-xs text-[#5A5B75] dark:text-[#A9ABC4] mt-1">
            <span className="font-mono-tabular">{training.code}</span>
            <span>·</span>
            <span>{training.category}</span>
            <span>·</span>
            <span>Niveau {training.level}</span>
            <span>·</span>
            <span className="tabular-nums">{training.durationHours} heures</span>
            <span>·</span>
            <span className="tabular-nums">{formatMGA(training.costMGA)}</span>
          </div>
        </div>

        <div className="flex items-center gap-2">
          {training.status === 'Active' && (
            <button
              type="button"
              onClick={() => updateTraining(training.id, { status: 'Clôturée' })}
              className="px-3 py-2 text-xs font-medium rounded-[6px] border border-[#43866C]/40 text-[#43866C] dark:text-[#66B898] hover:bg-[#43866C]/10 transition-colors"
            >
              Clôturer la formation
            </button>
          )}
          <button
            type="button"
            onClick={() => navigate(`/sessions?action=new&training=${training.id}`)}
            className="px-3.5 py-2 text-xs font-medium rounded-[6px] bg-[#5B5BD6] dark:bg-[#8989FF] text-white dark:text-[#19192D]"
          >
            Planifier une session
          </button>
        </div>
      </div>

      {/* Tabs Navigation */}
      <div className="flex items-center gap-1 overflow-x-auto border-b border-[#1A1A2E]/10 dark:border-white/10">
        {tabs.map((tab) => (
          <button
            key={tab.key}
            type="button"
            onClick={() => setActiveTab(tab.key)}
            className={`px-3.5 py-2.5 text-xs font-medium whitespace-nowrap shrink-0 border-b-2 transition-colors ${
              activeTab === tab.key
                ? 'border-[#5B5BD6] dark:border-[#8989FF] text-[#5B5BD6] dark:text-[#8989FF]'
                : 'border-transparent text-[#5A5B75] dark:text-[#A9ABC4] hover:text-[#1A1A2E] dark:hover:text-white'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Tab Content */}
      {activeTab === 'presentation' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
          <div className="lg:col-span-2 bg-white dark:bg-[#292943] border border-[#1A1A2E]/10 dark:border-white/10 rounded-[6px] p-5 space-y-4">
            <div>
              <h2 className="text-sm font-semibold text-[#1A1A2E] dark:text-[#F0F0FA] mb-1.5">
                Description du programme
              </h2>
              <p className="text-xs text-[#5A5B75] dark:text-[#A9ABC4] leading-relaxed">
                {training.description}
              </p>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-3 border-t border-[#1A1A2E]/8 dark:border-white/8">
              <div>
                <div className="text-[11px] font-semibold text-[#5A5B75] dark:text-[#A9ABC4]">
                  Public cible
                </div>
                <div className="text-xs text-[#1A1A2E] dark:text-[#F0F0FA] mt-1">
                  {training.targetAudience}
                </div>
              </div>
              <div>
                <div className="text-[11px] font-semibold text-[#5A5B75] dark:text-[#A9ABC4]">
                  Prérequis
                </div>
                <div className="text-xs text-[#1A1A2E] dark:text-[#F0F0FA] mt-1">
                  {training.prerequisites}
                </div>
              </div>
            </div>
            <div className="pt-3 border-t border-[#1A1A2E]/8 dark:border-white/8">
              <div className="text-[11px] font-semibold text-[#5A5B75] dark:text-[#A9ABC4] mb-2">
                Compétences associées
              </div>
              <div className="flex flex-wrap gap-2">
                {relatedSkills.length === 0 ? (
                  <span className="text-xs text-[#5A5B75] dark:text-[#A9ABC4]">
                    Aucune compétence liée.
                  </span>
                ) : (
                  relatedSkills.map((s) => (
                    <Link
                      key={s.id}
                      to="/competences"
                      className="px-2.5 py-1 text-xs rounded-[4px] bg-[#E7E7FA] dark:bg-[#8989FF]/15 text-[#5B5BD6] dark:text-[#8989FF] font-medium"
                    >
                      {s.name}
                    </Link>
                  ))
                )}
              </div>
            </div>
          </div>

          <div className="bg-white dark:bg-[#292943] border border-[#1A1A2E]/10 dark:border-white/10 rounded-[6px] p-5 space-y-3">
            <h2 className="text-sm font-semibold text-[#1A1A2E] dark:text-[#F0F0FA]">
              Paramètres clés
            </h2>
            <dl className="space-y-2.5 text-xs">
              <div className="flex justify-between py-1.5 border-b border-[#1A1A2E]/8 dark:border-white/8">
                <dt className="text-[#5A5B75] dark:text-[#A9ABC4]">Formateur principal</dt>
                <dd className="font-medium text-[#1A1A2E] dark:text-[#F0F0FA]">
                  {trainer ? (
                    <Link
                      to={`/formateurs/${trainer.id}`}
                      className="text-[#5B5BD6] dark:text-[#8989FF] hover:underline"
                    >
                      {trainer.fullName}
                    </Link>
                  ) : (
                    '—'
                  )}
                </dd>
              </div>
              <div className="flex justify-between py-1.5 border-b border-[#1A1A2E]/8 dark:border-white/8">
                <dt className="text-[#5A5B75] dark:text-[#A9ABC4]">Capacité standard</dt>
                <dd className="font-mono-tabular font-medium">
                  {training.maxParticipants} participants
                </dd>
              </div>
              <div className="flex justify-between py-1.5 border-b border-[#1A1A2E]/8 dark:border-white/8">
                <dt className="text-[#5A5B75] dark:text-[#A9ABC4]">Durée totale</dt>
                <dd className="font-mono-tabular font-medium">{training.durationHours} h</dd>
              </div>
              <div className="flex justify-between py-1.5 border-b border-[#1A1A2E]/8 dark:border-white/8">
                <dt className="text-[#5A5B75] dark:text-[#A9ABC4]">Coût indicatif</dt>
                <dd className="font-mono-tabular font-medium">{formatMGA(training.costMGA)}</dd>
              </div>
              <div className="flex justify-between py-1.5">
                <dt className="text-[#5A5B75] dark:text-[#A9ABC4]">Créée le</dt>
                <dd className="tabular-nums">{formatDateFR(training.createdAt)}</dd>
              </div>
            </dl>
          </div>
        </div>
      )}

      {activeTab === 'objectives' && (
        <div className="bg-white dark:bg-[#292943] border border-[#1A1A2E]/10 dark:border-white/10 rounded-[6px] p-5 space-y-4">
          <div className="flex items-center gap-2">
            <Target className="w-4 h-4 text-[#5B5BD6] dark:text-[#8989FF]" />
            <h2 className="text-sm font-semibold text-[#1A1A2E] dark:text-[#F0F0FA]">
              Objectifs pédagogiques visés
            </h2>
          </div>
          <ul className="space-y-2.5">
            {training.objectives.map((obj, idx) => (
              <li
                key={idx}
                className="flex items-start gap-2.5 p-3 rounded-[6px] bg-[#F7F7FC] dark:bg-[#22223A] text-xs text-[#1A1A2E] dark:text-[#F0F0FA]"
              >
                <CheckCircle2 className="w-4 h-4 text-[#43866C] shrink-0 mt-0.5" />
                <span>{obj}</span>
              </li>
            ))}
          </ul>
        </div>
      )}

      {activeTab === 'sessions' && (
        <div className="bg-white dark:bg-[#292943] border border-[#1A1A2E]/10 dark:border-white/10 rounded-[6px] overflow-hidden">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-[#1A1A2E]/10 dark:border-white/10 bg-[#F7F7FC] dark:bg-[#22223A] text-[11px] font-semibold text-[#5A5B75] dark:text-[#A9ABC4]">
                <th className="py-2.5 px-4">Session</th>
                <th className="py-2.5 px-3">Dates</th>
                <th className="py-2.5 px-3">Formateur</th>
                <th className="py-2.5 px-3">Lieu</th>
                <th className="py-2.5 px-3 text-right">Capacité</th>
                <th className="py-2.5 px-4">Statut</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#1A1A2E]/8 dark:divide-white/8 text-xs">
              {relatedSessions.map((ses) => {
                const tr = db.trainers.find((x) => x.id === ses.trainerId);
                const occ = getSessionReservedEnrollments(db.enrollments, ses.id).length;
                return (
                  <tr
                    key={ses.id}
                    onClick={() => navigate(`/sessions/${ses.id}`)}
                    className="hover:bg-[#F7F7FC] dark:hover:bg-white/5 cursor-pointer"
                  >
                    <td className="py-2.5 px-4">
                      <div className="font-medium text-[#1A1A2E] dark:text-[#F0F0FA]">
                        {ses.name}
                      </div>
                      <div className="text-[11px] text-[#5A5B75] dark:text-[#A9ABC4] font-mono-tabular">
                        {ses.code}
                      </div>
                    </td>
                    <td className="py-2.5 px-3 tabular-nums whitespace-nowrap">
                      {formatDateRangeFR(ses.startDate, ses.endDate)}
                    </td>
                    <td className="py-2.5 px-3 whitespace-nowrap">
                      {tr?.fullName ?? '—'}
                    </td>
                    <td className="py-2.5 px-3 text-[#5A5B75] dark:text-[#A9ABC4]">
                      {ses.location}
                    </td>
                    <td className="py-2.5 px-3 text-right font-mono-tabular">
                      {occ}/{ses.maxCapacity}
                    </td>
                    <td className="py-2.5 px-4">
                      <StatusTag status={ses.status} compact />
                    </td>
                  </tr>
                );
              })}
              {relatedSessions.length === 0 && (
                <tr>
                  <td colSpan={6} className="py-8 text-center text-xs text-[#5A5B75]">
                    Aucune session planifiée pour cette formation.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      )}

      {activeTab === 'participants' && (
        <div className="bg-white dark:bg-[#292943] border border-[#1A1A2E]/10 dark:border-white/10 rounded-[6px] overflow-hidden">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-[#1A1A2E]/10 dark:border-white/10 bg-[#F7F7FC] dark:bg-[#22223A] text-[11px] font-semibold text-[#5A5B75] dark:text-[#A9ABC4]">
                <th className="py-2.5 px-4">Participant</th>
                <th className="py-2.5 px-3">Organisation</th>
                <th className="py-2.5 px-3">Session</th>
                <th className="py-2.5 px-4">Statut inscription</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#1A1A2E]/8 dark:divide-white/8 text-xs">
              {relatedParticipants.map((item) => {
                const ses = db.sessions.find((s) => s.id === item.sessionId);
                return (
                  <tr key={item.participantId} className="hover:bg-[#F7F7FC] dark:hover:bg-white/5">
                    <td className="py-2.5 px-4">
                      <Link
                        to={`/participants/${item.participantId}`}
                        className="font-medium text-[#5B5BD6] dark:text-[#8989FF] hover:underline"
                      >
                        {item.name}
                      </Link>
                    </td>
                    <td className="py-2.5 px-3 text-[#5A5B75] dark:text-[#A9ABC4]">
                      {item.org}
                    </td>
                    <td className="py-2.5 px-3 font-mono-tabular">
                      {ses?.code ?? '—'}
                    </td>
                    <td className="py-2.5 px-4">
                      <StatusTag status={item.status} compact />
                    </td>
                  </tr>
                );
              })}
              {relatedParticipants.length === 0 && (
                <tr>
                  <td colSpan={4} className="py-8 text-center text-xs text-[#5A5B75]">
                    Aucun participant inscrit sur cette formation.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      )}

      {activeTab === 'materials' && (
        <div className="bg-white dark:bg-[#292943] border border-[#1A1A2E]/10 dark:border-white/10 rounded-[6px] p-4 space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold text-[#1A1A2E] dark:text-[#F0F0FA]">
              Supports pédagogiques associés
            </h2>
            <Link
              to="/documents"
              className="text-xs font-medium text-[#5B5BD6] dark:text-[#8989FF] hover:underline"
            >
              Gérer dans Documents
            </Link>
          </div>
          {relatedDocuments.length === 0 ? (
            <p className="text-xs text-[#5A5B75] dark:text-[#A9ABC4] py-4">
              Aucun document rattaché à ce programme.
            </p>
          ) : (
            <ul className="divide-y divide-[#1A1A2E]/8 dark:divide-white/8">
              {relatedDocuments.map((doc) => (
                <li key={doc.id} className="py-2.5 flex items-center justify-between gap-3 text-xs">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <FileText className="w-4 h-4 text-[#5B5BD6] dark:text-[#8989FF] shrink-0" />
                    <div className="min-w-0">
                      <div className="font-medium text-[#1A1A2E] dark:text-[#F0F0FA] truncate">
                        {doc.name}
                      </div>
                      <div className="text-[11px] text-[#5A5B75] dark:text-[#A9ABC4]">
                        {doc.type} · {doc.author} · {formatDateFR(doc.addedAt)}
                      </div>
                    </div>
                  </div>
                  <span className="font-mono-tabular text-[11px] text-[#5A5B75] dark:text-[#A9ABC4] shrink-0">
                    {doc.fileSize}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}

      {activeTab === 'results' && (
        <div className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="bg-white dark:bg-[#292943] border border-[#1A1A2E]/10 dark:border-white/10 rounded-[6px] p-4">
              <div className="flex items-center justify-between text-xs text-[#5A5B75] dark:text-[#A9ABC4]">
                <span>Taux de participation</span>
                <Users className="w-4 h-4 text-[#5B5BD6] dark:text-[#8989FF]" />
              </div>
              <div className="text-2xl font-bold mt-2 tabular-nums">
                {formatPercent(attendanceRate)}
              </div>
            </div>
            <div className="bg-white dark:bg-[#292943] border border-[#1A1A2E]/10 dark:border-white/10 rounded-[6px] p-4">
              <div className="flex items-center justify-between text-xs text-[#5A5B75] dark:text-[#A9ABC4]">
                <span>Score moyen évaluations</span>
                <BookOpen className="w-4 h-4 text-[#43866C]" />
              </div>
              <div className="text-2xl font-bold mt-2 tabular-nums">
                {formatPercent(avgEvalScore)}
              </div>
            </div>
            <div className="bg-white dark:bg-[#292943] border border-[#1A1A2E]/10 dark:border-white/10 rounded-[6px] p-4">
              <div className="flex items-center justify-between text-xs text-[#5A5B75] dark:text-[#A9ABC4]">
                <span>Sessions réalisées</span>
                <CalendarDays className="w-4 h-4 text-[#5C83AD]" />
              </div>
              <div className="text-2xl font-bold mt-2 tabular-nums">
                {relatedSessions.filter((s) => s.status === 'Terminée').length} /{' '}
                {relatedSessions.filter((s) => s.status !== 'Annulée').length}
              </div>
            </div>
          </div>

          <div className="bg-white dark:bg-[#292943] border border-[#1A1A2E]/10 dark:border-white/10 rounded-[6px] p-4">
            <h3 className="text-sm font-semibold text-[#1A1A2E] dark:text-[#F0F0FA] mb-3">
              Progression mesurée (Évaluation initiale vs finale)
            </h3>
            {beforeAfter.length === 0 ? (
              <p className="text-xs text-[#5A5B75] dark:text-[#A9ABC4]">
                Aucune paire d’évaluation initiale/finale enregistrée pour cette formation.
              </p>
            ) : (
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="border-b border-[#1A1A2E]/10 dark:border-white/10 text-[11px] font-semibold text-[#5A5B75] dark:text-[#A9ABC4]">
                    <th className="py-2 pr-3">Participant</th>
                    <th className="py-2 px-3 text-right">Initiale</th>
                    <th className="py-2 px-3 text-right">Finale</th>
                    <th className="py-2 pl-3 text-right">Progression</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#1A1A2E]/8 dark:divide-white/8">
                  {beforeAfter.map((row) => {
                    const p = db.participants.find((x) => x.id === row.participantId);
                    return (
                      <tr key={row.participantId + row.sessionId}>
                        <td className="py-2 pr-3 font-medium">
                          {p?.fullName ?? row.participantId}
                        </td>
                        <td className="py-2 px-3 text-right font-mono-tabular">
                          {row.initialScore} %
                        </td>
                        <td className="py-2 px-3 text-right font-mono-tabular">
                          {row.finalScore} %
                        </td>
                        <td className="py-2 pl-3 text-right font-mono-tabular font-semibold text-[#43866C]">
                          {row.delta >= 0 ? `+${row.delta}` : row.delta} pts
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
