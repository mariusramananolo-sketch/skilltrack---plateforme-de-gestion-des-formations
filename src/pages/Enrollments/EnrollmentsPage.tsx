import React, { useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  ArrowRightLeft,
  Check,
  ClipboardCheck,
  Plus,
  Search,
  XCircle,
} from 'lucide-react';
import { useSkillTrack } from '@/src/context/SkillTrackContext';
import { Enrollment, EnrollmentMode, EnrollmentStatus } from '@/src/types';
import { StatusTag } from '@/src/components/ui/StatusTag';
import { Modal } from '@/src/components/ui/Modal';
import { ConfirmModal } from '@/src/components/feedback/ConfirmModal';
import { EmptyState } from '@/src/components/ui/EmptyState';
import { getSessionReservedEnrollments } from '@/src/utils/calculations';
import { formatDateFR } from '@/src/utils/format';

const ENROLLMENT_STATUSES: EnrollmentStatus[] = [
  'En attente',
  'Confirmée',
  "Sur liste d'attente",
  'Terminée',
  'Annulée',
];

export const EnrollmentsPage: React.FC = () => {
  const {
    db,
    enrollParticipant,
    updateEnrollmentStatus,
    moveEnrollmentSession,
    cancelEnrollment,
    notify,
  } = useSkillTrack();
  const [searchParams, setSearchParams] = useSearchParams();

  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [sessionFilter, setSessionFilter] = useState(
    searchParams.get('session') ?? 'all'
  );

  const [modalOpen, setModalOpen] = useState(false);
  const [moveTarget, setMoveTarget] = useState<Enrollment | null>(null);
  const [moveSessionId, setMoveSessionId] = useState('');
  const [moveError, setMoveError] = useState('');
  const [cancelTarget, setCancelTarget] = useState<Enrollment | null>(null);

  const availableSessions = useMemo(
    () =>
      db.sessions.filter(
        (s) => s.status === 'Planifiée' || s.status === 'En cours'
      ),
    [db.sessions]
  );

  const [form, setForm] = useState({
    participantId: db.participants[0]?.id ?? '',
    sessionId: availableSessions[0]?.id ?? db.sessions[0]?.id ?? '',
    mode: 'Entreprise' as EnrollmentMode,
    status: 'Confirmée' as EnrollmentStatus,
    placeOnWaitlistIfFull: false,
    comments: '',
  });
  const [formError, setFormError] = useState('');

  useEffect(() => {
    if (searchParams.get('action') === 'new') {
      setFormError('');
      setModalOpen(true);
      setSearchParams({}, { replace: true });
    }
  }, [searchParams]);

  const selectedSession = db.sessions.find((s) => s.id === form.sessionId);
  const selectedSessionReserved = selectedSession
    ? getSessionReservedEnrollments(db.enrollments, selectedSession.id).length
    : 0;
  const isSelectedSessionFull = selectedSession
    ? selectedSessionReserved >= selectedSession.maxCapacity
    : false;

  const handleEnrollSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const res = enrollParticipant(form);
    if (!res.ok) {
      setFormError(res.error ?? 'Erreur lors de l’inscription.');
      return;
    }
    setModalOpen(false);
    setFormError('');
  };

  const handleConfirmOrPromote = (enr: Enrollment) => {
    const res = updateEnrollmentStatus(enr.id, 'Confirmée');
    if (!res.ok) {
      notify('Action bloquée par la capacité', 'error', res.error);
    }
  };

  const handleMoveSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!moveTarget || !moveSessionId) return;
    const res = moveEnrollmentSession(moveTarget.id, moveSessionId);
    if (!res.ok) {
      setMoveError(res.error ?? 'Impossible de déplacer le participant.');
      return;
    }
    setMoveTarget(null);
    setMoveError('');
  };

  const participantsMap = useMemo(
    () => new Map(db.participants.map((p) => [p.id, p])),
    [db.participants]
  );
  const sessionsMap = useMemo(
    () => new Map(db.sessions.map((s) => [s.id, s])),
    [db.sessions]
  );
  const trainingsMap = useMemo(
    () => new Map(db.trainings.map((t) => [t.id, t])),
    [db.trainings]
  );

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return db.enrollments.filter((enr) => {
      if (statusFilter !== 'all' && enr.status !== statusFilter) return false;
      if (sessionFilter !== 'all' && enr.sessionId !== sessionFilter) return false;
      if (!q) return true;
      const p = participantsMap.get(enr.participantId);
      const s = sessionsMap.get(enr.sessionId);
      const t = trainingsMap.get(enr.trainingId);
      return (
        (p?.fullName.toLowerCase().includes(q) ?? false) ||
        (p?.organization.toLowerCase().includes(q) ?? false) ||
        (s?.name.toLowerCase().includes(q) ?? false) ||
        (t?.title.toLowerCase().includes(q) ?? false)
      );
    });
  }, [
    db.enrollments,
    participantsMap,
    search,
    sessionFilter,
    sessionsMap,
    statusFilter,
    trainingsMap,
  ]);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-[#1A1A2E] dark:text-[#F0F0FA]">
            Inscriptions
          </h1>
          <p className="text-xs text-[#5A5B75] dark:text-[#A9ABC4] mt-0.5">
            Gestion des inscriptions, vérification des capacités, transferts et listes d’attente
          </p>
        </div>
        <button
          type="button"
          onClick={() => {
            setFormError('');
            setModalOpen(true);
          }}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium rounded-[6px] bg-[#5B5BD6] dark:bg-[#8989FF] text-white dark:text-[#19192D]"
        >
          <Plus className="w-3.5 h-3.5" />
          <span>Inscrire un participant</span>
        </button>
      </div>

      {/* Filters */}
      <div className="bg-white dark:bg-[#292943] border border-[#1A1A2E]/10 dark:border-white/10 rounded-[6px] p-3 flex flex-wrap items-center gap-3">
        <div className="relative flex-1 min-w-[200px]">
          <Search className="w-3.5 h-3.5 text-[#5A5B75] dark:text-[#A9ABC4] absolute left-2.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Rechercher participant, session ou formation..."
            className="w-full pl-8 pr-3 py-1.5 text-xs rounded-[6px] bg-[#F7F7FC] dark:bg-[#19192D] border border-[#1A1A2E]/12 dark:border-white/12"
          />
        </div>
        <select
          value={sessionFilter}
          onChange={(e) => setSessionFilter(e.target.value)}
          className="px-3 py-1.5 text-xs rounded-[6px] bg-[#F7F7FC] dark:bg-[#19192D] border border-[#1A1A2E]/12 dark:border-white/12 max-w-[260px]"
        >
          <option value="all">Toutes les sessions</option>
          {db.sessions.map((ses) => (
            <option key={ses.id} value={ses.id}>
              {ses.code} — {ses.name}
            </option>
          ))}
        </select>
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="px-3 py-1.5 text-xs rounded-[6px] bg-[#F7F7FC] dark:bg-[#19192D] border border-[#1A1A2E]/12 dark:border-white/12"
        >
          <option value="all">Tous les statuts</option>
          {ENROLLMENT_STATUSES.map((st) => (
            <option key={st} value={st}>
              {st}
            </option>
          ))}
        </select>
      </div>

      {filtered.length === 0 ? (
        <EmptyState
          icon={ClipboardCheck}
          title="Aucune inscription trouvée"
          description="Modifiez vos filtres ou enregistrez une nouvelle inscription."
          actionLabel="Nouvelle inscription"
          onAction={() => setModalOpen(true)}
        />
      ) : (
        <div className="bg-white dark:bg-[#292943] border border-[#1A1A2E]/10 dark:border-white/10 rounded-[6px] overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-[#1A1A2E]/10 dark:border-white/10 bg-[#F7F7FC] dark:bg-[#22223A] text-[11px] font-semibold text-[#5A5B75] dark:text-[#A9ABC4]">
                  <th className="py-2.5 px-4">Participant</th>
                  <th className="py-2.5 px-3">Formation & Session</th>
                  <th className="py-2.5 px-3">Date</th>
                  <th className="py-2.5 px-3">Mode</th>
                  <th className="py-2.5 px-3 text-right">Capacité</th>
                  <th className="py-2.5 px-3">Statut</th>
                  <th className="py-2.5 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#1A1A2E]/8 dark:divide-white/8">
                {filtered.map((enr) => {
                  const p = participantsMap.get(enr.participantId);
                  const ses = sessionsMap.get(enr.sessionId);
                  const tr = trainingsMap.get(enr.trainingId);
                  const reserved = ses
                    ? getSessionReservedEnrollments(db.enrollments, ses.id).length
                    : 0;

                  return (
                    <tr key={enr.id} className="hover:bg-[#F7F7FC] dark:hover:bg-white/5">
                      <td className="py-2.5 px-4">
                        <Link
                          to={`/participants/${enr.participantId}`}
                          className="font-semibold text-[#1A1A2E] dark:text-[#F0F0FA] hover:text-[#5B5BD6] dark:hover:text-[#8989FF]"
                        >
                          {p?.fullName ?? enr.participantId}
                        </Link>
                        <div className="text-[11px] text-[#5A5B75] dark:text-[#A9ABC4]">
                          {p?.organization ?? '—'}
                        </div>
                      </td>
                      <td className="py-2.5 px-3">
                        <Link
                          to={`/sessions/${enr.sessionId}`}
                          className="font-medium hover:text-[#5B5BD6] dark:hover:text-[#8989FF]"
                        >
                          {ses?.name ?? enr.sessionId}
                        </Link>
                        <div className="text-[11px] text-[#5A5B75] dark:text-[#A9ABC4]">
                          {tr?.title ?? '—'}
                        </div>
                      </td>
                      <td className="py-2.5 px-3 tabular-nums whitespace-nowrap">
                        {formatDateFR(enr.enrolledAt)}
                      </td>
                      <td className="py-2.5 px-3 text-[#5A5B75] dark:text-[#A9ABC4]">
                        {enr.mode}
                      </td>
                      <td className="py-2.5 px-3 text-right font-mono-tabular">
                        {ses ? `${reserved}/${ses.maxCapacity}` : '—'}
                      </td>
                      <td className="py-2.5 px-3">
                        <StatusTag status={enr.status} compact />
                      </td>
                      <td className="py-2.5 px-4 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-1">
                          {(enr.status === 'En attente' ||
                            enr.status === "Sur liste d'attente") && (
                            <button
                              type="button"
                              onClick={() => handleConfirmOrPromote(enr)}
                              title="Confirmer l’inscription"
                              className="p-1.5 rounded-[4px] text-[#43866C] hover:bg-[#43866C]/15"
                            >
                              <Check className="w-3.5 h-3.5" />
                            </button>
                          )}
                          {enr.status !== 'Annulée' && enr.status !== 'Terminée' && (
                            <>
                              <button
                                type="button"
                                onClick={() => {
                                  setMoveTarget(enr);
                                  setMoveSessionId(
                                    availableSessions.find((s) => s.id !== enr.sessionId)
                                      ?.id ?? ''
                                  );
                                  setMoveError('');
                                }}
                                title="Déplacer vers une autre session"
                                className="p-1.5 rounded-[4px] text-[#5A5B75] hover:bg-[#E7E7FA] dark:hover:bg-white/10 hover:text-[#5B5BD6]"
                              >
                                <ArrowRightLeft className="w-3.5 h-3.5" />
                              </button>
                              <button
                                type="button"
                                onClick={() => setCancelTarget(enr)}
                                title="Annuler l’inscription"
                                className="p-1.5 rounded-[4px] text-[#5A5B75] hover:bg-[#B85E65]/15 hover:text-[#B85E65]"
                              >
                                <XCircle className="w-3.5 h-3.5" />
                              </button>
                            </>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* New Enrollment Modal */}
      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title="Nouvelle inscription"
        subtitle="Vérification automatique des doublons et de la capacité disponible"
        size="md"
        footer={
          <>
            <button
              type="button"
              onClick={() => setModalOpen(false)}
              className="px-3.5 py-2 text-xs font-medium rounded-[6px] border border-[#1A1A2E]/15 dark:border-white/15"
            >
              Annuler
            </button>
            <button
              type="submit"
              form="enroll-form"
              className="px-4 py-2 text-xs font-medium rounded-[6px] bg-[#5B5BD6] dark:bg-[#8989FF] text-white dark:text-[#19192D]"
            >
              Enregistrer l’inscription
            </button>
          </>
        }
      >
        <form id="enroll-form" onSubmit={handleEnrollSubmit} className="space-y-3 text-xs">
          {formError && (
            <div className="p-2.5 rounded-[6px] bg-[#B85E65]/12 border border-[#B85E65]/30 text-[#B85E65]">
              {formError}
            </div>
          )}

          <div>
            <label className="block font-medium mb-1">Participant</label>
            <select
              value={form.participantId}
              onChange={(e) =>
                setForm((f) => ({ ...f, participantId: e.target.value }))
              }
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

          <div>
            <label className="block font-medium mb-1">Session</label>
            <select
              value={form.sessionId}
              onChange={(e) => setForm((f) => ({ ...f, sessionId: e.target.value }))}
              className="w-full px-3 py-2 rounded-[6px] bg-[#F7F7FC] dark:bg-[#19192D] border border-[#1A1A2E]/15 dark:border-white/15"
            >
              {availableSessions.map((ses) => {
                const occ = getSessionReservedEnrollments(db.enrollments, ses.id).length;
                return (
                  <option key={ses.id} value={ses.id}>
                    {ses.code} — {ses.name} ({occ}/{ses.maxCapacity})
                  </option>
                );
              })}
            </select>
          </div>

          {selectedSession && (
            <div className="p-2.5 rounded-[6px] bg-[#F7F7FC] dark:bg-[#22223A] flex items-center justify-between">
              <span>Places occupées :</span>
              <span
                className={`font-mono-tabular font-semibold ${
                  isSelectedSessionFull ? 'text-[#C28B4D]' : 'text-[#43866C]'
                }`}
              >
                {selectedSessionReserved} / {selectedSession.maxCapacity}
              </span>
            </div>
          )}

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block font-medium mb-1">Mode d’inscription</label>
              <select
                value={form.mode}
                onChange={(e) =>
                  setForm((f) => ({ ...f, mode: e.target.value as EnrollmentMode }))
                }
                className="w-full px-3 py-2 rounded-[6px] bg-[#F7F7FC] dark:bg-[#19192D] border border-[#1A1A2E]/15 dark:border-white/15"
              >
                <option value="Directe">Directe</option>
                <option value="Entreprise">Entreprise</option>
                <option value="Institutionnelle">Institutionnelle</option>
                <option value="En ligne">En ligne</option>
              </select>
            </div>
            <div>
              <label className="block font-medium mb-1">Statut initial</label>
              <select
                value={form.status}
                onChange={(e) =>
                  setForm((f) => ({ ...f, status: e.target.value as EnrollmentStatus }))
                }
                className="w-full px-3 py-2 rounded-[6px] bg-[#F7F7FC] dark:bg-[#19192D] border border-[#1A1A2E]/15 dark:border-white/15"
              >
                <option value="Confirmée">Confirmée</option>
                <option value="En attente">En attente</option>
                <option value="Sur liste d'attente">Sur liste d'attente</option>
              </select>
            </div>
          </div>

          {isSelectedSessionFull && (
            <label className="flex items-center gap-2 p-2.5 rounded-[6px] bg-[#C28B4D]/12 border border-[#C28B4D]/30 cursor-pointer">
              <input
                type="checkbox"
                checked={form.placeOnWaitlistIfFull}
                onChange={(e) =>
                  setForm((f) => ({ ...f, placeOnWaitlistIfFull: e.target.checked }))
                }
              />
              <span>
                Capacité atteinte : placer automatiquement sur liste d’attente
              </span>
            </label>
          )}

          <div>
            <label className="block font-medium mb-1">Commentaires</label>
            <input
              type="text"
              value={form.comments}
              onChange={(e) => setForm((f) => ({ ...f, comments: e.target.value }))}
              className="w-full px-3 py-2 rounded-[6px] bg-[#F7F7FC] dark:bg-[#19192D] border border-[#1A1A2E]/15 dark:border-white/15"
            />
          </div>
        </form>
      </Modal>

      {/* Move Session Modal */}
      <Modal
        open={Boolean(moveTarget)}
        onClose={() => setMoveTarget(null)}
        title="Déplacer vers une autre session"
        size="md"
        footer={
          <>
            <button
              type="button"
              onClick={() => setMoveTarget(null)}
              className="px-3.5 py-2 text-xs font-medium rounded-[6px] border border-[#1A1A2E]/15 dark:border-white/15"
            >
              Annuler
            </button>
            <button
              type="submit"
              form="move-form"
              className="px-4 py-2 text-xs font-medium rounded-[6px] bg-[#5B5BD6] dark:bg-[#8989FF] text-white dark:text-[#19192D]"
            >
              Déplacer
            </button>
          </>
        }
      >
        <form id="move-form" onSubmit={handleMoveSubmit} className="space-y-3 text-xs">
          {moveError && (
            <div className="p-2.5 rounded-[6px] bg-[#B85E65]/12 border border-[#B85E65]/30 text-[#B85E65]">
              {moveError}
            </div>
          )}
          <div>
            <label className="block font-medium mb-1">Session cible</label>
            <select
              value={moveSessionId}
              onChange={(e) => setMoveSessionId(e.target.value)}
              className="w-full px-3 py-2 rounded-[6px] bg-[#F7F7FC] dark:bg-[#19192D] border border-[#1A1A2E]/15 dark:border-white/15"
            >
              {availableSessions
                .filter((s) => s.id !== moveTarget?.sessionId)
                .map((ses) => {
                  const occ = getSessionReservedEnrollments(db.enrollments, ses.id).length;
                  return (
                    <option key={ses.id} value={ses.id}>
                      {ses.code} — {ses.name} ({occ}/{ses.maxCapacity})
                    </option>
                  );
                })}
            </select>
          </div>
        </form>
      </Modal>

      <ConfirmModal
        open={Boolean(cancelTarget)}
        onClose={() => setCancelTarget(null)}
        onConfirm={() => {
          if (cancelTarget) cancelEnrollment(cancelTarget.id);
        }}
        title="Annuler l’inscription"
        message="Souhaitez-vous annuler cette inscription ? Une place sera libérée dans la session."
        confirmLabel="Annuler l’inscription"
        danger
      />
    </div>
  );
};
