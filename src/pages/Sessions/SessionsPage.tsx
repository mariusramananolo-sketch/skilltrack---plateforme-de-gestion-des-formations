import React, { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import {
  ArrowUpDown,
  Ban,
  CalendarDays,
  CheckCircle2,
  Edit3,
  Eye,
  Plus,
  Search,
} from 'lucide-react';
import { useSkillTrack } from '@/src/context/SkillTrackContext';
import { Session, SessionStatus } from '@/src/types';
import { StatusTag } from '@/src/components/ui/StatusTag';
import { Modal } from '@/src/components/ui/Modal';
import { EmptyState } from '@/src/components/ui/EmptyState';
import {
  getSessionActiveAttendeeEnrollments,
  getSessionReservedEnrollments,
} from '@/src/utils/calculations';
import { formatDateRangeFR } from '@/src/utils/format';

const SESSION_STATUSES: SessionStatus[] = ['Planifiée', 'En cours', 'Terminée', 'Annulée'];

export const SessionsPage: React.FC = () => {
  const { db, addSession, updateSession, cancelSession, closeSession } = useSkillTrack();
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();

  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [trainingFilter, setTrainingFilter] = useState('all');
  const [sortAsc, setSortAsc] = useState(false);

  const [modalOpen, setModalOpen] = useState(false);
  const [editingSession, setEditingSession] = useState<Session | null>(null);
  const [cancelTarget, setCancelTarget] = useState<Session | null>(null);
  const [cancelReason, setCancelReason] = useState('');
  const [closeTarget, setCloseTarget] = useState<Session | null>(null);

  const [form, setForm] = useState({
    code: '',
    trainingId: db.trainings[0]?.id ?? '',
    name: '',
    startDate: '2027-01-18',
    endDate: '2027-01-20',
    scheduleTime: '08:30 - 15:30',
    durationHours: 18,
    trainerId: db.trainers[0]?.id ?? '',
    location: 'Salle Ankorondrano A — Antananarivo',
    maxCapacity: 14,
    status: 'Planifiée' as SessionStatus,
    agendaText: '',
    notes: '',
  });
  const [formError, setFormError] = useState('');

  const openCreateModal = (preselectedTrainingId?: string) => {
    const trId = preselectedTrainingId || db.trainings[0]?.id || '';
    const tr = db.trainings.find((t) => t.id === trId);
    setEditingSession(null);
    setFormError('');
    setForm({
      code: `SES-2027-${String(db.sessions.length + 1).padStart(2, '0')}`,
      trainingId: trId,
      name: tr ? `${tr.title} — Nouvelle session` : '',
      startDate: '2027-01-18',
      endDate: '2027-01-20',
      scheduleTime: '08:30 - 15:30',
      durationHours: tr?.durationHours ?? 18,
      trainerId: tr?.leadTrainerId ?? db.trainers[0]?.id ?? '',
      location: 'Salle Ankorondrano A — Antananarivo',
      maxCapacity: tr?.maxParticipants ?? db.preferences.defaultSessionCapacity,
      status: 'Planifiée',
      agendaText: 'Jour 1 : Cadrage et fondamentaux\nJour 2 : Ateliers pratiques\nJour 3 : Évaluation finale',
      notes: '',
    });
    setModalOpen(true);
  };

  useEffect(() => {
    if (searchParams.get('action') === 'new') {
      const trParam = searchParams.get('training') ?? undefined;
      openCreateModal(trParam);
      setSearchParams({}, { replace: true });
    }
  }, [searchParams]);

  const openEditModal = (s: Session) => {
    setEditingSession(s);
    setFormError('');
    setForm({
      code: s.code,
      trainingId: s.trainingId,
      name: s.name,
      startDate: s.startDate,
      endDate: s.endDate,
      scheduleTime: s.scheduleTime,
      durationHours: s.durationHours,
      trainerId: s.trainerId,
      location: s.location,
      maxCapacity: s.maxCapacity,
      status: s.status,
      agendaText: s.agenda.join('\n'),
      notes: s.notes ?? '',
    });
    setModalOpen(true);
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.name.trim() || !form.trainingId || !form.startDate || !form.endDate) {
      setFormError('Veuillez renseigner la formation, le nom et les dates de la session.');
      return;
    }
    if (form.endDate < form.startDate) {
      setFormError('La date de fin doit être postérieure ou égale à la date de début.');
      return;
    }

    const agenda = form.agendaText
      .split('\n')
      .map((l) => l.trim())
      .filter(Boolean);

    const payload = {
      code: form.code.trim(),
      trainingId: form.trainingId,
      name: form.name.trim(),
      startDate: form.startDate,
      endDate: form.endDate,
      scheduleTime: form.scheduleTime.trim(),
      durationHours: Number(form.durationHours) || 14,
      trainerId: form.trainerId,
      location: form.location.trim(),
      maxCapacity: Number(form.maxCapacity) || 14,
      status: form.status,
      agenda: agenda.length > 0 ? agenda : ['Programme standard de la session'],
      notes: form.notes.trim() || undefined,
    };

    if (editingSession) {
      updateSession(editingSession.id, payload, 'Paramètres de session mis à jour');
    } else {
      addSession(payload);
    }
    setModalOpen(false);
  };

  const trainingsById = useMemo(
    () => new Map(db.trainings.map((t) => [t.id, t])),
    [db.trainings]
  );
  const trainersById = useMemo(
    () => new Map(db.trainers.map((t) => [t.id, t])),
    [db.trainers]
  );

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return db.sessions
      .filter((s) => {
        if (statusFilter !== 'all' && s.status !== statusFilter) return false;
        if (trainingFilter !== 'all' && s.trainingId !== trainingFilter) return false;
        if (!q) return true;
        const tr = trainingsById.get(s.trainingId);
        const trainer = trainersById.get(s.trainerId);
        return (
          s.name.toLowerCase().includes(q) ||
          s.code.toLowerCase().includes(q) ||
          s.location.toLowerCase().includes(q) ||
          (tr?.title.toLowerCase().includes(q) ?? false) ||
          (trainer?.fullName.toLowerCase().includes(q) ?? false)
        );
      })
      .sort((a, b) =>
        sortAsc
          ? a.startDate.localeCompare(b.startDate)
          : b.startDate.localeCompare(a.startDate)
      );
  }, [
    db.sessions,
    search,
    sortAsc,
    statusFilter,
    trainersById,
    trainingFilter,
    trainingsById,
  ]);

  // Closure verification checklist for closeTarget
  const closeVerification = useMemo(() => {
    if (!closeTarget) return null;
    const activeEnr = getSessionActiveAttendeeEnrollments(db.enrollments, closeTarget.id);
    const attRecorded = new Set(
      db.attendance.filter((a) => a.sessionId === closeTarget.id).map((a) => a.participantId)
    );
    const missingAttendance = activeEnr.filter((e) => !attRecorded.has(e.participantId)).length;
    const hasEvals = db.evaluations.some(
      (ev) => ev.sessionId === closeTarget.id && ev.type !== 'Évaluation initiale'
    );
    return {
      enrolledCount: activeEnr.length,
      missingAttendance,
      hasEvals,
    };
  }, [closeTarget, db.attendance, db.enrollments, db.evaluations]);

  return (
    <div className="space-y-4">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-[#1A1A2E] dark:text-[#F0F0FA]">
            Sessions de formation
          </h1>
          <p className="text-xs text-[#5A5B75] dark:text-[#A9ABC4] mt-0.5">
            Planification des cohortes, lieux, formateurs affectés et suivi des capacités
          </p>
        </div>
        <button
          type="button"
          onClick={() => openCreateModal()}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium rounded-[6px] bg-[#5B5BD6] dark:bg-[#8989FF] text-white dark:text-[#19192D] hover:bg-[#4A4AC2] transition-colors"
        >
          <Plus className="w-3.5 h-3.5" />
          <span>Planifier une session</span>
        </button>
      </div>

      {/* Filters */}
      <div className="bg-white dark:bg-[#292943] border border-[#1A1A2E]/10 dark:border-white/10 rounded-[6px] p-3 flex flex-wrap items-center gap-3">
        <div className="relative flex-1 min-w-[220px]">
          <Search className="w-3.5 h-3.5 text-[#5A5B75] dark:text-[#A9ABC4] absolute left-2.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Rechercher une session, un lieu, un formateur..."
            className="w-full pl-8 pr-3 py-1.5 text-xs rounded-[6px] bg-[#F7F7FC] dark:bg-[#19192D] border border-[#1A1A2E]/12 dark:border-white/12 text-[#1A1A2E] dark:text-[#F0F0FA] focus:outline-none focus:border-[#5B5BD6]"
          />
        </div>

        <select
          value={trainingFilter}
          onChange={(e) => setTrainingFilter(e.target.value)}
          className="px-3 py-1.5 text-xs rounded-[6px] bg-[#F7F7FC] dark:bg-[#19192D] border border-[#1A1A2E]/12 dark:border-white/12 text-[#1A1A2E] dark:text-[#F0F0FA] max-w-[240px]"
        >
          <option value="all">Toutes les formations</option>
          {db.trainings.map((tr) => (
            <option key={tr.id} value={tr.id}>
              {tr.title}
            </option>
          ))}
        </select>

        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="px-3 py-1.5 text-xs rounded-[6px] bg-[#F7F7FC] dark:bg-[#19192D] border border-[#1A1A2E]/12 dark:border-white/12 text-[#1A1A2E] dark:text-[#F0F0FA]"
        >
          <option value="all">Tous les statuts</option>
          {SESSION_STATUSES.map((st) => (
            <option key={st} value={st}>
              {st}
            </option>
          ))}
        </select>
      </div>

      {/* Table */}
      {filtered.length === 0 ? (
        <EmptyState
          icon={CalendarDays}
          title="Aucune session trouvée"
          description="Modifiez vos filtres ou planifiez une nouvelle session de formation."
          actionLabel="Planifier une session"
          onAction={() => openCreateModal()}
        />
      ) : (
        <div className="bg-white dark:bg-[#292943] border border-[#1A1A2E]/10 dark:border-white/10 rounded-[6px] overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-[#1A1A2E]/10 dark:border-white/10 bg-[#F7F7FC] dark:bg-[#22223A] text-[11px] font-semibold text-[#5A5B75] dark:text-[#A9ABC4]">
                  <th className="py-2.5 px-4">Formation / Session</th>
                  <th className="py-2.5 px-3">
                    <button
                      type="button"
                      onClick={() => setSortAsc((v) => !v)}
                      className="inline-flex items-center gap-1 hover:text-[#1A1A2E] dark:hover:text-white"
                    >
                      <span>Date</span>
                      <ArrowUpDown className="w-3 h-3" />
                    </button>
                  </th>
                  <th className="py-2.5 px-3">Formateur</th>
                  <th className="py-2.5 px-3">Lieu</th>
                  <th className="py-2.5 px-3 text-right">Inscrits / Cap.</th>
                  <th className="py-2.5 px-3">Statut</th>
                  <th className="py-2.5 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#1A1A2E]/8 dark:divide-white/8 text-xs">
                {filtered.map((ses) => {
                  const tr = trainingsById.get(ses.trainingId);
                  const trainer = trainersById.get(ses.trainerId);
                  const enrolled = getSessionReservedEnrollments(
                    db.enrollments,
                    ses.id
                  ).length;
                  const full = enrolled >= ses.maxCapacity;

                  return (
                    <tr
                      key={ses.id}
                      className="hover:bg-[#F7F7FC] dark:hover:bg-white/5 transition-colors"
                    >
                      <td className="py-3 px-4">
                        <Link
                          to={`/sessions/${ses.id}`}
                          className="font-semibold text-[#1A1A2E] dark:text-[#F0F0FA] hover:text-[#5B5BD6] dark:hover:text-[#8989FF]"
                        >
                          {ses.name}
                        </Link>
                        <div className="text-[11px] text-[#5A5B75] dark:text-[#A9ABC4] mt-0.5">
                          <span className="font-mono-tabular">{ses.code}</span>
                          {tr && (
                            <>
                              <span> · </span>
                              <span>{tr.title}</span>
                            </>
                          )}
                        </div>
                      </td>
                      <td className="py-3 px-3 whitespace-nowrap">
                        <div className="tabular-nums text-[#1A1A2E] dark:text-[#F0F0FA]">
                          {formatDateRangeFR(ses.startDate, ses.endDate)}
                        </div>
                        <div className="text-[11px] font-mono-tabular text-[#5A5B75] dark:text-[#A9ABC4]">
                          {ses.scheduleTime}
                        </div>
                      </td>
                      <td className="py-3 px-3 whitespace-nowrap text-[#1A1A2E] dark:text-[#F0F0FA]">
                        {trainer?.fullName ?? '—'}
                      </td>
                      <td className="py-3 px-3 text-[#5A5B75] dark:text-[#A9ABC4] max-w-[180px] truncate">
                        {ses.location}
                      </td>
                      <td className="py-3 px-3 text-right font-mono-tabular whitespace-nowrap">
                        <span
                          className={`font-semibold ${
                            full
                              ? 'text-[#C28B4D]'
                              : 'text-[#1A1A2E] dark:text-[#F0F0FA]'
                          }`}
                        >
                          {enrolled}
                        </span>
                        <span className="text-[#5A5B75] dark:text-[#A9ABC4]">
                          {' '}
                          / {ses.maxCapacity}
                        </span>
                      </td>
                      <td className="py-3 px-3">
                        <StatusTag status={ses.status} compact />
                      </td>
                      <td className="py-3 px-4 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => navigate(`/sessions/${ses.id}`)}
                            title="Consulter"
                            className="p-1.5 rounded-[4px] text-[#5A5B75] dark:text-[#A9ABC4] hover:bg-[#E7E7FA] dark:hover:bg-white/10 hover:text-[#5B5BD6]"
                          >
                            <Eye className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => openEditModal(ses)}
                            title="Modifier"
                            className="p-1.5 rounded-[4px] text-[#5A5B75] dark:text-[#A9ABC4] hover:bg-[#E7E7FA] dark:hover:bg-white/10 hover:text-[#5B5BD6]"
                          >
                            <Edit3 className="w-3.5 h-3.5" />
                          </button>
                          {(ses.status === 'Planifiée' || ses.status === 'En cours') && (
                            <>
                              <button
                                type="button"
                                onClick={() => setCloseTarget(ses)}
                                title="Clôturer la session"
                                className="p-1.5 rounded-[4px] text-[#5A5B75] dark:text-[#A9ABC4] hover:bg-[#43866C]/15 hover:text-[#43866C]"
                              >
                                <CheckCircle2 className="w-3.5 h-3.5" />
                              </button>
                              <button
                                type="button"
                                onClick={() => {
                                  setCancelTarget(ses);
                                  setCancelReason('');
                                }}
                                title="Annuler la session"
                                className="p-1.5 rounded-[4px] text-[#5A5B75] dark:text-[#A9ABC4] hover:bg-[#B85E65]/15 hover:text-[#B85E65]"
                              >
                                <Ban className="w-3.5 h-3.5" />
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

      {/* Create / Edit Modal */}
      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editingSession ? 'Modifier la session' : 'Planifier une session'}
        size="lg"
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
              form="session-form"
              className="px-4 py-2 text-xs font-medium rounded-[6px] bg-[#5B5BD6] dark:bg-[#8989FF] text-white dark:text-[#19192D]"
            >
              {editingSession ? 'Enregistrer' : 'Créer la session'}
            </button>
          </>
        }
      >
        <form id="session-form" onSubmit={handleSave} className="space-y-4">
          {formError && (
            <div className="p-2.5 rounded-[6px] bg-[#B85E65]/12 border border-[#B85E65]/30 text-xs text-[#B85E65]">
              {formError}
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-medium mb-1">Code session *</label>
              <input
                type="text"
                required
                value={form.code}
                onChange={(e) => setForm((f) => ({ ...f, code: e.target.value }))}
                className="w-full px-3 py-2 text-xs rounded-[6px] bg-[#F7F7FC] dark:bg-[#19192D] border border-[#1A1A2E]/15 dark:border-white/15"
              />
            </div>
            <div className="sm:col-span-2">
              <label className="block text-xs font-medium mb-1">Formation associée *</label>
              <select
                value={form.trainingId}
                onChange={(e) => setForm((f) => ({ ...f, trainingId: e.target.value }))}
                className="w-full px-3 py-2 text-xs rounded-[6px] bg-[#F7F7FC] dark:bg-[#19192D] border border-[#1A1A2E]/15 dark:border-white/15"
              >
                {db.trainings.map((tr) => (
                  <option key={tr.id} value={tr.id}>
                    {tr.code} — {tr.title}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium mb-1">Nom de la session *</label>
            <input
              type="text"
              required
              value={form.name}
              onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
              className="w-full px-3 py-2 text-xs rounded-[6px] bg-[#F7F7FC] dark:bg-[#19192D] border border-[#1A1A2E]/15 dark:border-white/15"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-medium mb-1">Date de début *</label>
              <input
                type="date"
                required
                value={form.startDate}
                onChange={(e) => setForm((f) => ({ ...f, startDate: e.target.value }))}
                className="w-full px-3 py-2 text-xs rounded-[6px] bg-[#F7F7FC] dark:bg-[#19192D] border border-[#1A1A2E]/15 dark:border-white/15"
              />
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">Date de fin *</label>
              <input
                type="date"
                required
                value={form.endDate}
                onChange={(e) => setForm((f) => ({ ...f, endDate: e.target.value }))}
                className="w-full px-3 py-2 text-xs rounded-[6px] bg-[#F7F7FC] dark:bg-[#19192D] border border-[#1A1A2E]/15 dark:border-white/15"
              />
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">Horaires</label>
              <input
                type="text"
                value={form.scheduleTime}
                onChange={(e) => setForm((f) => ({ ...f, scheduleTime: e.target.value }))}
                placeholder="08:30 - 15:30"
                className="w-full px-3 py-2 text-xs rounded-[6px] bg-[#F7F7FC] dark:bg-[#19192D] border border-[#1A1A2E]/15 dark:border-white/15"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-medium mb-1">Formateur</label>
              <select
                value={form.trainerId}
                onChange={(e) => setForm((f) => ({ ...f, trainerId: e.target.value }))}
                className="w-full px-3 py-2 text-xs rounded-[6px] bg-[#F7F7FC] dark:bg-[#19192D] border border-[#1A1A2E]/15 dark:border-white/15"
              >
                {db.trainers.map((tr) => (
                  <option key={tr.id} value={tr.id}>
                    {tr.fullName}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">Capacité maximale</label>
              <input
                type="number"
                min={1}
                value={form.maxCapacity}
                onChange={(e) =>
                  setForm((f) => ({ ...f, maxCapacity: Number(e.target.value) }))
                }
                className="w-full px-3 py-2 text-xs rounded-[6px] bg-[#F7F7FC] dark:bg-[#19192D] border border-[#1A1A2E]/15 dark:border-white/15"
              />
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">Statut</label>
              <select
                value={form.status}
                onChange={(e) =>
                  setForm((f) => ({ ...f, status: e.target.value as SessionStatus }))
                }
                className="w-full px-3 py-2 text-xs rounded-[6px] bg-[#F7F7FC] dark:bg-[#19192D] border border-[#1A1A2E]/15 dark:border-white/15"
              >
                {SESSION_STATUSES.map((st) => (
                  <option key={st} value={st}>
                    {st}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="sm:col-span-2">
              <label className="block text-xs font-medium mb-1">Lieu</label>
              <input
                type="text"
                value={form.location}
                onChange={(e) => setForm((f) => ({ ...f, location: e.target.value }))}
                className="w-full px-3 py-2 text-xs rounded-[6px] bg-[#F7F7FC] dark:bg-[#19192D] border border-[#1A1A2E]/15 dark:border-white/15"
              />
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">Durée (heures)</label>
              <input
                type="number"
                min={1}
                value={form.durationHours}
                onChange={(e) =>
                  setForm((f) => ({ ...f, durationHours: Number(e.target.value) }))
                }
                className="w-full px-3 py-2 text-xs rounded-[6px] bg-[#F7F7FC] dark:bg-[#19192D] border border-[#1A1A2E]/15 dark:border-white/15"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium mb-1">
              Programme détaillé (une étape par ligne)
            </label>
            <textarea
              rows={3}
              value={form.agendaText}
              onChange={(e) => setForm((f) => ({ ...f, agendaText: e.target.value }))}
              className="w-full px-3 py-2 text-xs rounded-[6px] bg-[#F7F7FC] dark:bg-[#19192D] border border-[#1A1A2E]/15 dark:border-white/15"
            />
          </div>
        </form>
      </Modal>

      {/* Cancel Session Modal */}
      <Modal
        open={Boolean(cancelTarget)}
        onClose={() => setCancelTarget(null)}
        title="Annuler la session"
        subtitle={cancelTarget?.name}
        size="md"
        footer={
          <>
            <button
              type="button"
              onClick={() => setCancelTarget(null)}
              className="px-3.5 py-2 text-xs font-medium rounded-[6px] border border-[#1A1A2E]/15 dark:border-white/15"
            >
              Retour
            </button>
            <button
              type="button"
              onClick={() => {
                if (cancelTarget) {
                  cancelSession(cancelTarget.id, cancelReason);
                  setCancelTarget(null);
                }
              }}
              className="px-3.5 py-2 text-xs font-medium rounded-[6px] bg-[#B85E65] text-white"
            >
              Confirmer l’annulation
            </button>
          </>
        }
      >
        <div className="space-y-3 text-xs">
          <p className="text-[#5A5B75] dark:text-[#A9ABC4]">
            L’annulation marquera la session comme annulée et l’exclura automatiquement des
            statistiques d’absences.
          </p>
          <div>
            <label className="block font-medium mb-1">Motif de l’annulation</label>
            <input
              type="text"
              value={cancelReason}
              onChange={(e) => setCancelReason(e.target.value)}
              placeholder="Ex. Report de calendrier ou indisponibilité salle"
              className="w-full px-3 py-2 text-xs rounded-[6px] bg-[#F7F7FC] dark:bg-[#19192D] border border-[#1A1A2E]/15 dark:border-white/15"
            />
          </div>
        </div>
      </Modal>

      {/* Close Session Verification Modal */}
      <Modal
        open={Boolean(closeTarget)}
        onClose={() => setCloseTarget(null)}
        title="Vérification avant clôture de session"
        subtitle={closeTarget?.name}
        size="md"
        footer={
          <>
            <button
              type="button"
              onClick={() => setCloseTarget(null)}
              className="px-3.5 py-2 text-xs font-medium rounded-[6px] border border-[#1A1A2E]/15 dark:border-white/15"
            >
              Annuler
            </button>
            <button
              type="button"
              onClick={() => {
                if (closeTarget) {
                  closeSession(closeTarget.id);
                  setCloseTarget(null);
                }
              }}
              className="px-3.5 py-2 text-xs font-medium rounded-[6px] bg-[#43866C] text-white"
            >
              Clôturer la session
            </button>
          </>
        }
      >
        {closeVerification && closeTarget && (
          <div className="space-y-3 text-xs">
            <p className="text-[#5A5B75] dark:text-[#A9ABC4]">
              Vérifiez l’état des présences et évaluations avant de marquer cette session comme
              terminée :
            </p>
            <div className="space-y-2">
              <div className="flex items-center justify-between p-2.5 rounded-[6px] bg-[#F7F7FC] dark:bg-[#22223A]">
                <span>Feuille de présence ({closeVerification.enrolledCount} inscrits)</span>
                {closeVerification.missingAttendance === 0 ? (
                  <span className="font-semibold text-[#43866C]">Complète</span>
                ) : (
                  <Link
                    to={`/presences?session=${closeTarget.id}`}
                    className="font-semibold text-[#C28B4D] hover:underline"
                  >
                    {closeVerification.missingAttendance} manquante(s) · Saisir
                  </Link>
                )}
              </div>
              <div className="flex items-center justify-between p-2.5 rounded-[6px] bg-[#F7F7FC] dark:bg-[#22223A]">
                <span>Évaluations finales / pratiques</span>
                {closeVerification.hasEvals ? (
                  <span className="font-semibold text-[#43866C]">Enregistrées</span>
                ) : (
                  <Link
                    to={`/evaluations?session=${closeTarget.id}`}
                    className="font-semibold text-[#C28B4D] hover:underline"
                  >
                    Aucune saisie · Ouvrir
                  </Link>
                )}
              </div>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
};
