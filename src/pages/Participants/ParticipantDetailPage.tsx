import React, { useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, FileText } from 'lucide-react';
import { useSkillTrack } from '@/src/context/SkillTrackContext';
import { StatusTag } from '@/src/components/ui/StatusTag';
import { calculateParticipantAttendanceRate } from '@/src/utils/calculations';
import { formatDateFR, formatDateRangeFR, formatPercent } from '@/src/utils/format';

type Tab = 'profil' | 'formations' | 'presences' | 'evaluations' | 'documents' | 'historique';

export const ParticipantDetailPage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const { db } = useSkillTrack();
  const [tab, setTab] = useState<Tab>('profil');

  const participant = db.participants.find((p) => p.id === id);

  const enrollments = useMemo(
    () => db.enrollments.filter((e) => e.participantId === id),
    [db.enrollments, id]
  );

  const attendance = useMemo(
    () => db.attendance.filter((a) => a.participantId === id),
    [db.attendance, id]
  );

  const attendanceRate = useMemo(
    () => (id ? calculateParticipantAttendanceRate(db, id) : null),
    [db, id]
  );

  const evaluations = useMemo(
    () => db.evaluations.filter((e) => e.participantId === id),
    [db.evaluations, id]
  );

  const skills = useMemo(
    () => db.participantSkills.filter((ps) => ps.participantId === id),
    [db.participantSkills, id]
  );

  const documents = useMemo(() => {
    const enrolledTrainingIds = new Set(enrollments.map((e) => e.trainingId));
    return db.documents.filter(
      (d) =>
        d.participantId === id ||
        (d.trainingId && enrolledTrainingIds.has(d.trainingId))
    );
  }, [db.documents, enrollments, id]);

  if (!participant) {
    return (
      <div className="bg-white dark:bg-[#292943] border border-[#1A1A2E]/10 dark:border-white/10 rounded-[6px] p-8 text-center">
        <p className="text-sm font-semibold">Participant introuvable</p>
        <Link
          to="/participants"
          className="inline-block mt-3 text-xs text-[#5B5BD6] dark:text-[#8989FF] hover:underline"
        >
          Retour aux participants
        </Link>
      </div>
    );
  }

  const tabs: Array<{ key: Tab; label: string }> = [
    { key: 'profil', label: 'Profil' },
    { key: 'formations', label: `Formations (${enrollments.length})` },
    { key: 'presences', label: `Présences (${attendance.length})` },
    { key: 'evaluations', label: `Évaluations (${evaluations.length})` },
    { key: 'documents', label: `Documents (${documents.length})` },
    { key: 'historique', label: 'Historique' },
  ];

  const attendanceCounts = {
    present: attendance.filter((a) => a.status === 'Présent').length,
    late: attendance.filter((a) => a.status === 'Retard').length,
    absent: attendance.filter((a) => a.status === 'Absent').length,
    excused: attendance.filter((a) => a.status === 'Excusé').length,
  };

  return (
    <div className="space-y-4">
      <div>
        <Link
          to="/participants"
          className="inline-flex items-center gap-1 text-xs text-[#5A5B75] dark:text-[#A9ABC4] hover:text-[#5B5BD6] mb-2"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>Retour aux participants</span>
        </Link>
        <div className="flex flex-wrap items-center gap-2.5">
          <h1 className="text-xl font-bold text-[#1A1A2E] dark:text-[#F0F0FA]">
            {participant.fullName}
          </h1>
          <StatusTag status={participant.status} />
        </div>
        <div className="flex flex-wrap items-center gap-2 text-xs text-[#5A5B75] dark:text-[#A9ABC4] mt-1">
          <span className="font-mono-tabular">{participant.code}</span>
          <span>·</span>
          <span>{participant.role}</span>
          <span>·</span>
          <span>{participant.organization}</span>
          <span>·</span>
          <span>{participant.location}</span>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex items-center gap-1 overflow-x-auto border-b border-[#1A1A2E]/10 dark:border-white/10">
        {tabs.map((t) => (
          <button
            key={t.key}
            type="button"
            onClick={() => setTab(t.key)}
            className={`px-3.5 py-2.5 text-xs font-medium whitespace-nowrap shrink-0 border-b-2 transition-colors ${
              tab === t.key
                ? 'border-[#5B5BD6] dark:border-[#8989FF] text-[#5B5BD6] dark:text-[#8989FF]'
                : 'border-transparent text-[#5A5B75] dark:text-[#A9ABC4]'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {tab === 'profil' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          <div className="bg-white dark:bg-[#292943] border border-[#1A1A2E]/10 dark:border-white/10 rounded-[6px] p-5 space-y-3 text-xs">
            <h2 className="text-sm font-semibold">Informations personnelles & contact</h2>
            <dl className="space-y-2">
              <div className="flex justify-between py-1.5 border-b border-[#1A1A2E]/8 dark:border-white/8">
                <dt className="text-[#5A5B75] dark:text-[#A9ABC4]">Identifiant</dt>
                <dd className="font-mono-tabular font-medium">{participant.code}</dd>
              </div>
              <div className="flex justify-between py-1.5 border-b border-[#1A1A2E]/8 dark:border-white/8">
                <dt className="text-[#5A5B75] dark:text-[#A9ABC4]">Email</dt>
                <dd>{participant.email}</dd>
              </div>
              <div className="flex justify-between py-1.5 border-b border-[#1A1A2E]/8 dark:border-white/8">
                <dt className="text-[#5A5B75] dark:text-[#A9ABC4]">Téléphone</dt>
                <dd className="font-mono-tabular">{participant.phone}</dd>
              </div>
              <div className="flex justify-between py-1.5">
                <dt className="text-[#5A5B75] dark:text-[#A9ABC4]">Date d’inscription</dt>
                <dd className="tabular-nums">{formatDateFR(participant.registeredAt)}</dd>
              </div>
            </dl>
          </div>

          <div className="bg-white dark:bg-[#292943] border border-[#1A1A2E]/10 dark:border-white/10 rounded-[6px] p-5 space-y-3 text-xs">
            <h2 className="text-sm font-semibold">Rattachement professionnel</h2>
            <dl className="space-y-2">
              <div className="flex justify-between py-1.5 border-b border-[#1A1A2E]/8 dark:border-white/8">
                <dt className="text-[#5A5B75] dark:text-[#A9ABC4]">Organisation</dt>
                <dd className="font-medium">{participant.organization}</dd>
              </div>
              <div className="flex justify-between py-1.5 border-b border-[#1A1A2E]/8 dark:border-white/8">
                <dt className="text-[#5A5B75] dark:text-[#A9ABC4]">Fonction</dt>
                <dd>{participant.role}</dd>
              </div>
              <div className="flex justify-between py-1.5 border-b border-[#1A1A2E]/8 dark:border-white/8">
                <dt className="text-[#5A5B75] dark:text-[#A9ABC4]">Secteur d’activité</dt>
                <dd>{participant.sector}</dd>
              </div>
              <div className="flex justify-between py-1.5">
                <dt className="text-[#5A5B75] dark:text-[#A9ABC4]">Ville</dt>
                <dd>{participant.location}</dd>
              </div>
            </dl>
          </div>
        </div>
      )}

      {tab === 'formations' && (
        <div className="bg-white dark:bg-[#292943] border border-[#1A1A2E]/10 dark:border-white/10 rounded-[6px] overflow-hidden">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="border-b border-[#1A1A2E]/10 dark:border-white/10 bg-[#F7F7FC] dark:bg-[#22223A] text-[11px] font-semibold text-[#5A5B75] dark:text-[#A9ABC4]">
                <th className="py-2.5 px-4">Formation</th>
                <th className="py-2.5 px-3">Session</th>
                <th className="py-2.5 px-3">Dates</th>
                <th className="py-2.5 px-3">Mode</th>
                <th className="py-2.5 px-4">Statut</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#1A1A2E]/8 dark:divide-white/8">
              {enrollments.map((enr) => {
                const tr = db.trainings.find((t) => t.id === enr.trainingId);
                const ses = db.sessions.find((s) => s.id === enr.sessionId);
                return (
                  <tr key={enr.id} className="hover:bg-[#F7F7FC] dark:hover:bg-white/5">
                    <td className="py-2.5 px-4 font-medium">
                      <Link
                        to={`/formations/${enr.trainingId}`}
                        className="text-[#5B5BD6] dark:text-[#8989FF] hover:underline"
                      >
                        {tr?.title ?? enr.trainingId}
                      </Link>
                    </td>
                    <td className="py-2.5 px-3">
                      <Link
                        to={`/sessions/${enr.sessionId}`}
                        className="hover:underline"
                      >
                        {ses?.name ?? enr.sessionId}
                      </Link>
                    </td>
                    <td className="py-2.5 px-3 tabular-nums whitespace-nowrap">
                      {ses ? formatDateRangeFR(ses.startDate, ses.endDate) : '—'}
                    </td>
                    <td className="py-2.5 px-3 text-[#5A5B75] dark:text-[#A9ABC4]">
                      {enr.mode}
                    </td>
                    <td className="py-2.5 px-4">
                      <StatusTag status={enr.status} compact />
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      {tab === 'presences' && (
        <div className="space-y-4">
          <div className="grid grid-cols-2 sm:grid-cols-5 gap-3 text-xs">
            <div className="bg-white dark:bg-[#292943] border border-[#1A1A2E]/10 dark:border-white/10 rounded-[6px] p-3">
              <div className="text-[#5A5B75] dark:text-[#A9ABC4]">Taux de participation</div>
              <div className="text-lg font-bold mt-1 tabular-nums">
                {formatPercent(attendanceRate)}
              </div>
            </div>
            <div className="bg-white dark:bg-[#292943] border border-[#1A1A2E]/10 dark:border-white/10 rounded-[6px] p-3">
              <div className="text-[#5A5B75] dark:text-[#A9ABC4]">Présents</div>
              <div className="text-lg font-bold mt-1 tabular-nums text-[#43866C]">
                {attendanceCounts.present}
              </div>
            </div>
            <div className="bg-white dark:bg-[#292943] border border-[#1A1A2E]/10 dark:border-white/10 rounded-[6px] p-3">
              <div className="text-[#5A5B75] dark:text-[#A9ABC4]">Retards</div>
              <div className="text-lg font-bold mt-1 tabular-nums text-[#C28B4D]">
                {attendanceCounts.late}
              </div>
            </div>
            <div className="bg-white dark:bg-[#292943] border border-[#1A1A2E]/10 dark:border-white/10 rounded-[6px] p-3">
              <div className="text-[#5A5B75] dark:text-[#A9ABC4]">Excusés</div>
              <div className="text-lg font-bold mt-1 tabular-nums text-[#5C83AD]">
                {attendanceCounts.excused}
              </div>
            </div>
            <div className="bg-white dark:bg-[#292943] border border-[#1A1A2E]/10 dark:border-white/10 rounded-[6px] p-3">
              <div className="text-[#5A5B75] dark:text-[#A9ABC4]">Absences</div>
              <div className="text-lg font-bold mt-1 tabular-nums text-[#B85E65]">
                {attendanceCounts.absent}
              </div>
            </div>
          </div>

          <div className="bg-white dark:bg-[#292943] border border-[#1A1A2E]/10 dark:border-white/10 rounded-[6px] overflow-hidden">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-[#1A1A2E]/10 dark:border-white/10 bg-[#F7F7FC] dark:bg-[#22223A] text-[11px] font-semibold text-[#5A5B75] dark:text-[#A9ABC4]">
                  <th className="py-2.5 px-4">Session</th>
                  <th className="py-2.5 px-3">Date</th>
                  <th className="py-2.5 px-3">Heure d’arrivée</th>
                  <th className="py-2.5 px-3">Statut</th>
                  <th className="py-2.5 px-4">Commentaire</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#1A1A2E]/8 dark:divide-white/8">
                {attendance.map((rec) => {
                  const ses = db.sessions.find((s) => s.id === rec.sessionId);
                  return (
                    <tr key={rec.id}>
                      <td className="py-2.5 px-4 font-medium">
                        {ses?.name ?? rec.sessionId}
                      </td>
                      <td className="py-2.5 px-3 tabular-nums">
                        {formatDateFR(rec.updatedAt)}
                      </td>
                      <td className="py-2.5 px-3 font-mono-tabular">
                        {rec.arrivalTime ?? '—'}
                      </td>
                      <td className="py-2.5 px-3">
                        <StatusTag status={rec.status} compact />
                      </td>
                      <td className="py-2.5 px-4 text-[#5A5B75] dark:text-[#A9ABC4]">
                        {rec.comment ?? '—'}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {tab === 'evaluations' && (
        <div className="space-y-4">
          <div className="bg-white dark:bg-[#292943] border border-[#1A1A2E]/10 dark:border-white/10 rounded-[6px] p-4">
            <h2 className="text-sm font-semibold mb-3">Notes & Évaluations</h2>
            {evaluations.length === 0 ? (
              <p className="text-xs text-[#5A5B75]">Aucune évaluation enregistrée.</p>
            ) : (
              <div className="divide-y divide-[#1A1A2E]/8 dark:divide-white/8 text-xs">
                {evaluations.map((ev) => {
                  const tr = db.trainings.find((t) => t.id === ev.trainingId);
                  return (
                    <div key={ev.id} className="py-3 space-y-1">
                      <div className="flex items-center justify-between">
                        <div className="font-semibold">
                          {tr?.title ?? ev.trainingId} · {ev.type}
                        </div>
                        <span className="font-mono-tabular font-bold text-[#5B5BD6] dark:text-[#8989FF]">
                          {ev.totalScore} %
                        </span>
                      </div>
                      <p className="text-[#5A5B75] dark:text-[#A9ABC4]">{ev.comments}</p>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          <div className="bg-white dark:bg-[#292943] border border-[#1A1A2E]/10 dark:border-white/10 rounded-[6px] p-4">
            <h2 className="text-sm font-semibold mb-3">Compétences suivies</h2>
            {skills.length === 0 ? (
              <p className="text-xs text-[#5A5B75]">Aucune compétence évaluée.</p>
            ) : (
              <div className="space-y-2.5 text-xs">
                {skills.map((ps) => {
                  const sk = db.skills.find((s) => s.id === ps.skillId);
                  return (
                    <div
                      key={ps.id}
                      className="p-3 rounded-[6px] bg-[#F7F7FC] dark:bg-[#22223A] flex flex-wrap items-center justify-between gap-3"
                    >
                      <div>
                        <div className="font-semibold">{sk?.name ?? ps.skillId}</div>
                        <div className="text-[11px] text-[#5A5B75] dark:text-[#A9ABC4]">
                          {ps.trainerComment}
                        </div>
                      </div>
                      <div className="font-mono-tabular text-xs">
                        Initial {ps.initialLevel}/5 → Actuel{' '}
                        <span className="font-bold text-[#5B5BD6] dark:text-[#8989FF]">
                          {ps.currentLevel}/5
                        </span>{' '}
                        (Cible {ps.targetLevel}/5)
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      )}

      {tab === 'documents' && (
        <div className="bg-white dark:bg-[#292943] border border-[#1A1A2E]/10 dark:border-white/10 rounded-[6px] p-4">
          <h2 className="text-sm font-semibold mb-3">
            Attestations, certificats et supports associés
          </h2>
          {documents.length === 0 ? (
            <p className="text-xs text-[#5A5B75]">Aucun document disponible.</p>
          ) : (
            <ul className="divide-y divide-[#1A1A2E]/8 dark:divide-white/8 text-xs">
              {documents.map((doc) => (
                <li key={doc.id} className="py-2.5 flex items-center justify-between gap-3">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <FileText className="w-4 h-4 text-[#5B5BD6] dark:text-[#8989FF] shrink-0" />
                    <div className="min-w-0">
                      <div className="font-medium truncate">{doc.name}</div>
                      <div className="text-[11px] text-[#5A5B75] dark:text-[#A9ABC4]">
                        {doc.type} · {formatDateFR(doc.addedAt)}
                      </div>
                    </div>
                  </div>
                  <span className="font-mono-tabular text-[11px] text-[#5A5B75]">
                    {doc.fileSize}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}

      {tab === 'historique' && (
        <div className="bg-white dark:bg-[#292943] border border-[#1A1A2E]/10 dark:border-white/10 rounded-[6px] p-4">
          <h2 className="text-sm font-semibold mb-3">Historique du parcours</h2>
          <ul className="space-y-2.5 text-xs">
            <li className="pb-2 border-b border-[#1A1A2E]/8 dark:border-white/8">
              <span className="font-semibold">Création du dossier participant</span> ·{' '}
              <span className="text-[#5A5B75] tabular-nums">
                {formatDateFR(participant.registeredAt)}
              </span>
            </li>
            {enrollments.map((enr) => {
              const ses = db.sessions.find((s) => s.id === enr.sessionId);
              return (
                <li
                  key={enr.id}
                  className="pb-2 border-b border-[#1A1A2E]/8 dark:border-white/8 flex items-center justify-between"
                >
                  <div>
                    <span className="font-medium">
                      Inscription ({enr.mode}) — {ses?.name ?? enr.sessionId}
                    </span>
                    <div className="text-[11px] text-[#5A5B75] tabular-nums">
                      {formatDateFR(enr.enrolledAt)}
                    </div>
                  </div>
                  <StatusTag status={enr.status} compact />
                </li>
              );
            })}
          </ul>
        </div>
      )}
    </div>
  );
};
