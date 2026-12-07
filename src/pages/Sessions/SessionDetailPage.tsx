import React, { useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  CheckCircle2,
  ClipboardCheck,
  Clock,
  FileText,
  History,
  MapPin,
  UserCheck,
  Users,
} from 'lucide-react';
import { useSkillTrack } from '@/src/context/SkillTrackContext';
import { StatusTag } from '@/src/components/ui/StatusTag';
import { Modal } from '@/src/components/ui/Modal';
import {
  calculateSessionAttendanceRate,
  getSessionReservedEnrollments,
  getSessionWaitlistEnrollments,
} from '@/src/utils/calculations';
import { formatDateFR, formatDateRangeFR, formatPercent } from '@/src/utils/format';

export const SessionDetailPage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const {
    db,
    assignTrainerToSession,
    closeSession,
    enrollParticipant,
  } = useSkillTrack();

  const [enrollModalOpen, setEnrollModalOpen] = useState(false);
  const [selectedParticipantId, setSelectedParticipantId] = useState(
    db.participants[0]?.id ?? ''
  );
  const [placeOnWaitlist, setPlaceOnWaitlist] = useState(false);
  const [enrollError, setEnrollError] = useState('');

  const session = db.sessions.find((s) => s.id === id);
  const training = db.trainings.find((t) => t.id === session?.trainingId);
  const trainer = db.trainers.find((tr) => tr.id === session?.trainerId);

  const enrollments = useMemo(
    () => db.enrollments.filter((e) => e.sessionId === id && e.status !== 'Annulée'),
    [db.enrollments, id]
  );

  const reservedCount = useMemo(
    () => (id ? getSessionReservedEnrollments(db.enrollments, id).length : 0),
    [db.enrollments, id]
  );
  const waitlistCount = useMemo(
    () => (id ? getSessionWaitlistEnrollments(db.enrollments, id).length : 0),
    [db.enrollments, id]
  );

  const attendanceRecords = useMemo(
    () => db.attendance.filter((a) => a.sessionId === id),
    [db.attendance, id]
  );
  const attendanceRate = useMemo(
    () => (id ? calculateSessionAttendanceRate(db, id) : null),
    [db, id]
  );

  const evaluations = useMemo(
    () => db.evaluations.filter((ev) => ev.sessionId === id),
    [db.evaluations, id]
  );

  const documents = useMemo(
    () =>
      db.documents.filter(
        (d) => d.sessionId === id || (training && d.trainingId === training.id)
      ),
    [db.documents, id, training]
  );

  if (!session) {
    return (
      <div className="bg-white dark:bg-[#292943] border border-[#1A1A2E]/10 dark:border-white/10 rounded-[6px] p-8 text-center">
        <p className="text-sm font-semibold">Session introuvable</p>
        <Link
          to="/sessions"
          className="inline-block mt-3 text-xs text-[#5B5BD6] dark:text-[#8989FF] hover:underline"
        >
          Retour aux sessions
        </Link>
      </div>
    );
  }

  const handleQuickEnroll = (e: React.FormEvent) => {
    e.preventDefault();
    const res = enrollParticipant({
      participantId: selectedParticipantId,
      sessionId: session.id,
      mode: 'Directe',
      placeOnWaitlistIfFull: placeOnWaitlist,
    });
    if (!res.ok) {
      setEnrollError(res.error ?? 'Impossible d’inscrire le participant.');
      return;
    }
    setEnrollError('');
    setEnrollModalOpen(false);
  };

  return (
    <div className="space-y-4">
      {/* Header */}
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <Link
            to="/sessions"
            className="inline-flex items-center gap-1 text-xs text-[#5A5B75] dark:text-[#A9ABC4] hover:text-[#5B5BD6] mb-2"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Retour aux sessions</span>
          </Link>
          <div className="flex flex-wrap items-center gap-2.5">
            <h1 className="text-xl font-bold text-[#1A1A2E] dark:text-[#F0F0FA]">
              {session.name}
            </h1>
            <StatusTag status={session.status} />
          </div>
          <div className="flex flex-wrap items-center gap-2 text-xs text-[#5A5B75] dark:text-[#A9ABC4] mt-1">
            <span className="font-mono-tabular">{session.code}</span>
            {training && (
              <>
                <span>·</span>
                <Link
                  to={`/formations/${training.id}`}
                  className="text-[#5B5BD6] dark:text-[#8989FF] hover:underline"
                >
                  {training.title}
                </Link>
              </>
            )}
            <span>·</span>
            <span className="tabular-nums">
              {formatDateRangeFR(session.startDate, session.endDate)}
            </span>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {session.status !== 'Annulée' && (
            <>
              <button
                type="button"
                onClick={() => navigate(`/presences?session=${session.id}`)}
                className="px-3 py-2 text-xs font-medium rounded-[6px] border border-[#1A1A2E]/15 dark:border-white/15 bg-white dark:bg-[#292943] hover:bg-[#F7F7FC] dark:hover:bg-white/10"
              >
                Prendre les présences
              </button>
              <button
                type="button"
                onClick={() => navigate(`/evaluations?session=${session.id}`)}
                className="px-3 py-2 text-xs font-medium rounded-[6px] border border-[#1A1A2E]/15 dark:border-white/15 bg-white dark:bg-[#292943] hover:bg-[#F7F7FC] dark:hover:bg-white/10"
              >
                Saisir évaluations
              </button>
            </>
          )}
          {(session.status === 'Planifiée' || session.status === 'En cours') && (
            <button
              type="button"
              onClick={() => closeSession(session.id)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium rounded-[6px] bg-[#43866C] text-white"
            >
              <CheckCircle2 className="w-3.5 h-3.5" />
              <span>Clôturer la session</span>
            </button>
          )}
        </div>
      </div>

      {/* Summary Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="bg-white dark:bg-[#292943] border border-[#1A1A2E]/10 dark:border-white/10 rounded-[6px] p-4">
          <div className="flex items-center justify-between text-xs text-[#5A5B75] dark:text-[#A9ABC4]">
            <span>Horaires & Durée</span>
            <Clock className="w-4 h-4 text-[#5B5BD6] dark:text-[#8989FF]" />
          </div>
          <div className="mt-1.5 text-sm font-semibold font-mono-tabular">
            {session.scheduleTime}
          </div>
          <div className="text-[11px] text-[#5A5B75] dark:text-[#A9ABC4] mt-0.5 tabular-nums">
            {session.durationHours} heures au total
          </div>
        </div>

        <div className="bg-white dark:bg-[#292943] border border-[#1A1A2E]/10 dark:border-white/10 rounded-[6px] p-4">
          <div className="flex items-center justify-between text-xs text-[#5A5B75] dark:text-[#A9ABC4]">
            <span>Lieu</span>
            <MapPin className="w-4 h-4 text-[#5C83AD]" />
          </div>
          <div className="mt-1.5 text-xs font-semibold">{session.location}</div>
        </div>

        <div className="bg-white dark:bg-[#292943] border border-[#1A1A2E]/10 dark:border-white/10 rounded-[6px] p-4">
          <div className="flex items-center justify-between text-xs text-[#5A5B75] dark:text-[#A9ABC4]">
            <span>Remplissage</span>
            <Users className="w-4 h-4 text-[#7777E5]" />
          </div>
          <div className="mt-1.5 text-lg font-bold font-mono-tabular">
            {reservedCount} / {session.maxCapacity}
          </div>
          <div className="text-[11px] text-[#5A5B75] dark:text-[#A9ABC4]">
            {waitlistCount} sur liste d’attente
          </div>
        </div>

        <div className="bg-white dark:bg-[#292943] border border-[#1A1A2E]/10 dark:border-white/10 rounded-[6px] p-4">
          <div className="flex items-center justify-between text-xs text-[#5A5B75] dark:text-[#A9ABC4]">
            <span>Taux de présence</span>
            <ClipboardCheck className="w-4 h-4 text-[#43866C]" />
          </div>
          <div className="mt-1.5 text-lg font-bold tabular-nums">
            {formatPercent(attendanceRate)}
          </div>
          <div className="text-[11px] text-[#5A5B75] dark:text-[#A9ABC4]">
            {attendanceRecords.length} relevé(s) saisi(s)
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        {/* Left: Participants & Evaluations */}
        <div className="lg:col-span-2 space-y-4">
          <section className="bg-white dark:bg-[#292943] border border-[#1A1A2E]/10 dark:border-white/10 rounded-[6px]">
            <div className="flex items-center justify-between px-4 py-3 border-b border-[#1A1A2E]/10 dark:border-white/10">
              <h2 className="text-sm font-semibold">
                Participants inscrits ({enrollments.length})
              </h2>
              {session.status !== 'Annulée' && session.status !== 'Terminée' && (
                <button
                  type="button"
                  onClick={() => {
                    setEnrollError('');
                    setEnrollModalOpen(true);
                  }}
                  className="px-2.5 py-1.5 text-xs font-medium rounded-[4px] bg-[#E7E7FA] dark:bg-[#8989FF]/20 text-[#5B5BD6] dark:text-[#8989FF]"
                >
                  + Inscrire un participant
                </button>
              )}
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="border-b border-[#1A1A2E]/8 dark:border-white/8 bg-[#F7F7FC] dark:bg-[#22223A] text-[11px] font-semibold text-[#5A5B75] dark:text-[#A9ABC4]">
                    <th className="py-2 px-4">Participant</th>
                    <th className="py-2 px-3">Organisation</th>
                    <th className="py-2 px-3">Inscription</th>
                    <th className="py-2 px-4">Présence</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#1A1A2E]/8 dark:divide-white/8">
                  {enrollments.map((enr) => {
                    const p = db.participants.find((x) => x.id === enr.participantId);
                    const att = attendanceRecords.find(
                      (a) => a.participantId === enr.participantId
                    );
                    return (
                      <tr key={enr.id} className="hover:bg-[#F7F7FC] dark:hover:bg-white/5">
                        <td className="py-2.5 px-4">
                          {p ? (
                            <Link
                              to={`/participants/${p.id}`}
                              className="font-medium text-[#5B5BD6] dark:text-[#8989FF] hover:underline"
                            >
                              {p.fullName}
                            </Link>
                          ) : (
                            enr.participantId
                          )}
                        </td>
                        <td className="py-2.5 px-3 text-[#5A5B75] dark:text-[#A9ABC4]">
                          {p?.organization ?? '—'}
                        </td>
                        <td className="py-2.5 px-3">
                          <StatusTag status={enr.status} compact />
                        </td>
                        <td className="py-2.5 px-4">
                          {att ? (
                            <StatusTag status={att.status} compact />
                          ) : (
                            <span className="text-[11px] text-[#5A5B75] dark:text-[#A9ABC4]">
                              Non saisie
                            </span>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                  {enrollments.length === 0 && (
                    <tr>
                      <td colSpan={4} className="py-6 text-center text-[#5A5B75]">
                        Aucun participant inscrit.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </section>

          {/* Evaluations Summary */}
          <section className="bg-white dark:bg-[#292943] border border-[#1A1A2E]/10 dark:border-white/10 rounded-[6px] p-4">
            <div className="flex items-center justify-between mb-3">
              <h2 className="text-sm font-semibold">
                Évaluations de la session ({evaluations.length})
              </h2>
              <Link
                to={`/evaluations?session=${session.id}`}
                className="text-xs font-medium text-[#5B5BD6] dark:text-[#8989FF] hover:underline"
              >
                Gérer les évaluations
              </Link>
            </div>
            {evaluations.length === 0 ? (
              <p className="text-xs text-[#5A5B75] dark:text-[#A9ABC4]">
                Aucune évaluation enregistrée pour cette session.
              </p>
            ) : (
              <div className="divide-y divide-[#1A1A2E]/8 dark:divide-white/8 text-xs">
                {evaluations.map((ev) => {
                  const p = db.participants.find((x) => x.id === ev.participantId);
                  return (
                    <div key={ev.id} className="py-2 flex items-center justify-between gap-2">
                      <div>
                        <span className="font-medium">{p?.fullName ?? ev.participantId}</span>
                        <span className="text-[#5A5B75] dark:text-[#A9ABC4]">
                          {' '}
                          · {ev.type}
                        </span>
                      </div>
                      <span className="font-mono-tabular font-semibold text-[#5B5BD6] dark:text-[#8989FF]">
                        {ev.totalScore} %
                      </span>
                    </div>
                  );
                })}
              </div>
            )}
          </section>
        </div>

        {/* Right: Trainer, Agenda, Documents, History */}
        <div className="space-y-4">
          <section className="bg-white dark:bg-[#292943] border border-[#1A1A2E]/10 dark:border-white/10 rounded-[6px] p-4 space-y-2.5">
            <div className="flex items-center gap-2 text-sm font-semibold">
              <UserCheck className="w-4 h-4 text-[#5B5BD6] dark:text-[#8989FF]" />
              <h2>Formateur affecté</h2>
            </div>
            <div className="text-xs">
              <Link
                to={`/formateurs/${trainer?.id ?? ''}`}
                className="font-semibold text-[#5B5BD6] dark:text-[#8989FF] hover:underline"
              >
                {trainer?.fullName ?? 'Non assigné'}
              </Link>
              {trainer && (
                <div className="text-[11px] text-[#5A5B75] dark:text-[#A9ABC4] mt-0.5">
                  {trainer.specialties.join(' · ')}
                </div>
              )}
            </div>
            <div className="pt-2">
              <label className="block text-[11px] text-[#5A5B75] dark:text-[#A9ABC4] mb-1">
                Réassigner un formateur
              </label>
              <select
                value={session.trainerId}
                onChange={(e) => assignTrainerToSession(session.id, e.target.value)}
                className="w-full px-2.5 py-1.5 text-xs rounded-[6px] bg-[#F7F7FC] dark:bg-[#19192D] border border-[#1A1A2E]/15 dark:border-white/15"
              >
                {db.trainers.map((tr) => (
                  <option key={tr.id} value={tr.id}>
                    {tr.fullName}
                  </option>
                ))}
              </select>
            </div>
          </section>

          <section className="bg-white dark:bg-[#292943] border border-[#1A1A2E]/10 dark:border-white/10 rounded-[6px] p-4">
            <h2 className="text-sm font-semibold mb-2.5">Programme de la session</h2>
            <ul className="space-y-1.5 text-xs text-[#5A5B75] dark:text-[#A9ABC4]">
              {session.agenda.map((item, idx) => (
                <li key={idx} className="flex items-start gap-2">
                  <span className="font-mono-tabular text-[11px] text-[#5B5BD6] dark:text-[#8989FF] mt-0.5">
                    {String(idx + 1).padStart(2, '0')}.
                  </span>
                  <span className="text-[#1A1A2E] dark:text-[#F0F0FA]">{item}</span>
                </li>
              ))}
            </ul>
          </section>

          <section className="bg-white dark:bg-[#292943] border border-[#1A1A2E]/10 dark:border-white/10 rounded-[6px] p-4">
            <div className="flex items-center gap-2 text-sm font-semibold mb-2.5">
              <FileText className="w-4 h-4 text-[#5C83AD]" />
              <h2>Supports pédagogiques ({documents.length})</h2>
            </div>
            {documents.length === 0 ? (
              <p className="text-xs text-[#5A5B75]">Aucun support associé.</p>
            ) : (
              <ul className="space-y-1.5 text-xs">
                {documents.map((d) => (
                  <li key={d.id} className="truncate text-[#1A1A2E] dark:text-[#F0F0FA]">
                    · {d.name}
                  </li>
                ))}
              </ul>
            )}
          </section>

          <section className="bg-white dark:bg-[#292943] border border-[#1A1A2E]/10 dark:border-white/10 rounded-[6px] p-4">
            <div className="flex items-center gap-2 text-sm font-semibold mb-2.5">
              <History className="w-4 h-4 text-[#5A5B75]" />
              <h2>Historique</h2>
            </div>
            <ul className="space-y-2 text-xs">
              {session.history.map((h) => (
                <li key={h.id} className="border-b border-[#1A1A2E]/6 dark:border-white/6 pb-1.5 last:border-none">
                  <div className="font-medium text-[#1A1A2E] dark:text-[#F0F0FA]">
                    {h.action}
                  </div>
                  <div className="text-[11px] text-[#5A5B75] dark:text-[#A9ABC4]">
                    {formatDateFR(h.date)} · {h.author}
                  </div>
                </li>
              ))}
            </ul>
          </section>
        </div>
      </div>

      {/* Quick Enroll Modal */}
      <Modal
        open={enrollModalOpen}
        onClose={() => setEnrollModalOpen(false)}
        title="Inscrire un participant"
        subtitle={`${session.name} (${reservedCount}/${session.maxCapacity} places occupées)`}
        size="md"
        footer={
          <>
            <button
              type="button"
              onClick={() => setEnrollModalOpen(false)}
              className="px-3.5 py-2 text-xs font-medium rounded-[6px] border border-[#1A1A2E]/15 dark:border-white/15"
            >
              Annuler
            </button>
            <button
              type="submit"
              form="quick-enroll-form"
              className="px-3.5 py-2 text-xs font-medium rounded-[6px] bg-[#5B5BD6] dark:bg-[#8989FF] text-white dark:text-[#19192D]"
            >
              Valider l’inscription
            </button>
          </>
        }
      >
        <form id="quick-enroll-form" onSubmit={handleQuickEnroll} className="space-y-3 text-xs">
          {enrollError && (
            <div className="p-2.5 rounded-[6px] bg-[#B85E65]/12 border border-[#B85E65]/30 text-[#B85E65]">
              {enrollError}
            </div>
          )}
          <div>
            <label className="block font-medium mb-1">Participant</label>
            <select
              value={selectedParticipantId}
              onChange={(e) => setSelectedParticipantId(e.target.value)}
              className="w-full px-3 py-2 rounded-[6px] bg-[#F7F7FC] dark:bg-[#19192D] border border-[#1A1A2E]/15 dark:border-white/15"
            >
              {db.participants
                .filter((p) => p.status !== 'Archivé')
                .map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.fullName} — {p.organization}
                  </option>
                ))}
            </select>
          </div>
          {reservedCount >= session.maxCapacity && (
            <label className="flex items-center gap-2 p-2.5 rounded-[6px] bg-[#C28B4D]/12 border border-[#C28B4D]/30 cursor-pointer">
              <input
                type="checkbox"
                checked={placeOnWaitlist}
                onChange={(e) => setPlaceOnWaitlist(e.target.checked)}
              />
              <span>
                Session complète ({reservedCount}/{session.maxCapacity}). Placer explicitement
                sur liste d’attente.
              </span>
            </label>
          )}
        </form>
      </Modal>
    </div>
  );
};
