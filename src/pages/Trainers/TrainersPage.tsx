import React, { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { CalendarPlus, Edit3, Eye, Plus, Search, UserCheck } from 'lucide-react';
import { useSkillTrack } from '@/src/context/SkillTrackContext';
import { Trainer, TrainerStatus } from '@/src/types';
import { StatusTag } from '@/src/components/ui/StatusTag';
import { Modal } from '@/src/components/ui/Modal';
import { EmptyState } from '@/src/components/ui/EmptyState';

export const TrainersPage: React.FC = () => {
  const { db, addTrainer, updateTrainer, assignTrainerToSession } = useSkillTrack();
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();

  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<Trainer | null>(null);
  const [assignModalTrainer, setAssignModalTrainer] = useState<Trainer | null>(null);
  const [selectedSessionId, setSelectedSessionId] = useState('');

  const [form, setForm] = useState({
    fullName: '',
    email: '',
    phone: '+261 34 ',
    specialtiesText: '',
    skillsText: '',
    bio: '',
    availability: 'Lun – Ven',
    status: 'Disponible' as TrainerStatus,
  });

  const openCreateModal = () => {
    setEditing(null);
    setForm({
      fullName: '',
      email: '',
      phone: '+261 34 ',
      specialtiesText: '',
      skillsText: '',
      bio: '',
      availability: 'Lun – Ven',
      status: 'Disponible',
    });
    setModalOpen(true);
  };

  useEffect(() => {
    if (searchParams.get('action') === 'new') {
      openCreateModal();
      setSearchParams({}, { replace: true });
    }
  }, [searchParams]);

  const openEditModal = (tr: Trainer) => {
    setEditing(tr);
    setForm({
      fullName: tr.fullName,
      email: tr.email,
      phone: tr.phone,
      specialtiesText: tr.specialties.join(', '),
      skillsText: tr.skills.join(', '),
      bio: tr.bio,
      availability: tr.availability,
      status: tr.status,
    });
    setModalOpen(true);
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.fullName.trim() || !form.email.trim()) return;
    const payload = {
      fullName: form.fullName.trim(),
      email: form.email.trim(),
      phone: form.phone.trim(),
      specialties: form.specialtiesText
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean),
      skills: form.skillsText
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean),
      bio: form.bio.trim(),
      availability: form.availability.trim(),
      status: form.status,
    };
    if (editing) {
      updateTrainer(editing.id, payload);
    } else {
      addTrainer(payload);
    }
    setModalOpen(false);
  };

  const upcomingSessions = useMemo(
    () =>
      db.sessions.filter(
        (s) => s.status === 'Planifiée' || s.status === 'En cours'
      ),
    [db.sessions]
  );

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return db.trainers.filter((tr) => {
      if (statusFilter !== 'all' && tr.status !== statusFilter) return false;
      if (!q) return true;
      return (
        tr.fullName.toLowerCase().includes(q) ||
        tr.specialties.some((s) => s.toLowerCase().includes(q)) ||
        tr.code.toLowerCase().includes(q)
      );
    });
  }, [db.trainers, search, statusFilter]);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-[#1A1A2E] dark:text-[#F0F0FA]">
            Formateurs
          </h1>
          <p className="text-xs text-[#5A5B75] dark:text-[#A9ABC4] mt-0.5">
            Équipe pédagogique, spécialités, disponibilités et charge de sessions
          </p>
        </div>
        <button
          type="button"
          onClick={openCreateModal}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium rounded-[6px] bg-[#5B5BD6] dark:bg-[#8989FF] text-white dark:text-[#19192D]"
        >
          <Plus className="w-3.5 h-3.5" />
          <span>Ajouter un formateur</span>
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
            placeholder="Rechercher par nom ou spécialité..."
            className="w-full pl-8 pr-3 py-1.5 text-xs rounded-[6px] bg-[#F7F7FC] dark:bg-[#19192D] border border-[#1A1A2E]/12 dark:border-white/12"
          />
        </div>
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="px-3 py-1.5 text-xs rounded-[6px] bg-[#F7F7FC] dark:bg-[#19192D] border border-[#1A1A2E]/12 dark:border-white/12"
        >
          <option value="all">Tous les statuts</option>
          <option value="Disponible">Disponible</option>
          <option value="En mission">En mission</option>
          <option value="Indisponible">Indisponible</option>
          <option value="Archivé">Archivé</option>
        </select>
      </div>

      {filtered.length === 0 ? (
        <EmptyState
          icon={UserCheck}
          title="Aucun formateur trouvé"
          description="Aucun formateur ne correspond aux critères sélectionnés."
          actionLabel="Ajouter un formateur"
          onAction={openCreateModal}
        />
      ) : (
        <div className="bg-white dark:bg-[#292943] border border-[#1A1A2E]/10 dark:border-white/10 rounded-[6px] overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-[#1A1A2E]/10 dark:border-white/10 bg-[#F7F7FC] dark:bg-[#22223A] text-[11px] font-semibold text-[#5A5B75] dark:text-[#A9ABC4]">
                  <th className="py-2.5 px-4">Formateur</th>
                  <th className="py-2.5 px-3">Spécialités</th>
                  <th className="py-2.5 px-3 text-right">Formations</th>
                  <th className="py-2.5 px-3 text-right">Sessions à venir</th>
                  <th className="py-2.5 px-3 text-right">Sessions réalisées</th>
                  <th className="py-2.5 px-3">Statut</th>
                  <th className="py-2.5 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#1A1A2E]/8 dark:divide-white/8 text-xs">
                {filtered.map((tr) => {
                  const leadTrainings = db.trainings.filter(
                    (t) => t.leadTrainerId === tr.id
                  ).length;
                  const upcomingCount = db.sessions.filter(
                    (s) =>
                      s.trainerId === tr.id &&
                      (s.status === 'Planifiée' || s.status === 'En cours')
                  ).length;
                  const doneCount = db.sessions.filter(
                    (s) => s.trainerId === tr.id && s.status === 'Terminée'
                  ).length;

                  return (
                    <tr key={tr.id} className="hover:bg-[#F7F7FC] dark:hover:bg-white/5">
                      <td className="py-3 px-4">
                        <Link
                          to={`/formateurs/${tr.id}`}
                          className="font-semibold text-[#1A1A2E] dark:text-[#F0F0FA] hover:text-[#5B5BD6] dark:hover:text-[#8989FF]"
                        >
                          {tr.fullName}
                        </Link>
                        <div className="text-[11px] text-[#5A5B75] dark:text-[#A9ABC4]">
                          <span className="font-mono-tabular">{tr.code}</span> · {tr.email}
                        </div>
                      </td>
                      <td className="py-3 px-3 text-[#5A5B75] dark:text-[#A9ABC4] max-w-[240px]">
                        {tr.specialties.join(' · ')}
                      </td>
                      <td className="py-3 px-3 text-right font-mono-tabular font-semibold">
                        {leadTrainings}
                      </td>
                      <td className="py-3 px-3 text-right font-mono-tabular font-semibold text-[#5B5BD6] dark:text-[#8989FF]">
                        {upcomingCount}
                      </td>
                      <td className="py-3 px-3 text-right font-mono-tabular font-semibold">
                        {doneCount}
                      </td>
                      <td className="py-3 px-3">
                        <StatusTag status={tr.status} compact />
                      </td>
                      <td className="py-3 px-4 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => navigate(`/formateurs/${tr.id}`)}
                            title="Consulter la fiche"
                            className="p-1.5 rounded-[4px] text-[#5A5B75] hover:bg-[#E7E7FA] dark:hover:bg-white/10 hover:text-[#5B5BD6]"
                          >
                            <Eye className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setAssignModalTrainer(tr);
                              setSelectedSessionId(upcomingSessions[0]?.id ?? '');
                            }}
                            title="Assigner à une session"
                            className="p-1.5 rounded-[4px] text-[#5A5B75] hover:bg-[#E7E7FA] dark:hover:bg-white/10 hover:text-[#5B5BD6]"
                          >
                            <CalendarPlus className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => openEditModal(tr)}
                            title="Modifier"
                            className="p-1.5 rounded-[4px] text-[#5A5B75] hover:bg-[#E7E7FA] dark:hover:bg-white/10 hover:text-[#5B5BD6]"
                          >
                            <Edit3 className="w-3.5 h-3.5" />
                          </button>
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

      {/* Create / Edit Trainer Modal */}
      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? 'Modifier le formateur' : 'Nouveau formateur'}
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
              form="trainer-form"
              className="px-4 py-2 text-xs font-medium rounded-[6px] bg-[#5B5BD6] dark:bg-[#8989FF] text-white dark:text-[#19192D]"
            >
              Enregistrer
            </button>
          </>
        }
      >
        <form id="trainer-form" onSubmit={handleSave} className="space-y-3 text-xs">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block font-medium mb-1">Nom complet *</label>
              <input
                type="text"
                required
                value={form.fullName}
                onChange={(e) => setForm((f) => ({ ...f, fullName: e.target.value }))}
                className="w-full px-3 py-2 rounded-[6px] bg-[#F7F7FC] dark:bg-[#19192D] border border-[#1A1A2E]/15 dark:border-white/15"
              />
            </div>
            <div>
              <label className="block font-medium mb-1">Email *</label>
              <input
                type="email"
                required
                value={form.email}
                onChange={(e) => setForm((f) => ({ ...f, email: e.target.value }))}
                className="w-full px-3 py-2 rounded-[6px] bg-[#F7F7FC] dark:bg-[#19192D] border border-[#1A1A2E]/15 dark:border-white/15"
              />
            </div>
            <div>
              <label className="block font-medium mb-1">Téléphone</label>
              <input
                type="text"
                value={form.phone}
                onChange={(e) => setForm((f) => ({ ...f, phone: e.target.value }))}
                className="w-full px-3 py-2 rounded-[6px] bg-[#F7F7FC] dark:bg-[#19192D] border border-[#1A1A2E]/15 dark:border-white/15"
              />
            </div>
            <div>
              <label className="block font-medium mb-1">Statut</label>
              <select
                value={form.status}
                onChange={(e) =>
                  setForm((f) => ({ ...f, status: e.target.value as TrainerStatus }))
                }
                className="w-full px-3 py-2 rounded-[6px] bg-[#F7F7FC] dark:bg-[#19192D] border border-[#1A1A2E]/15 dark:border-white/15"
              >
                <option value="Disponible">Disponible</option>
                <option value="En mission">En mission</option>
                <option value="Indisponible">Indisponible</option>
                <option value="Archivé">Archivé</option>
              </select>
            </div>
          </div>

          <div>
            <label className="block font-medium mb-1">
              Spécialités (séparées par des virgules)
            </label>
            <input
              type="text"
              value={form.specialtiesText}
              onChange={(e) =>
                setForm((f) => ({ ...f, specialtiesText: e.target.value }))
              }
              placeholder="Gestion financière, Audit, Contrôle de gestion"
              className="w-full px-3 py-2 rounded-[6px] bg-[#F7F7FC] dark:bg-[#19192D] border border-[#1A1A2E]/15 dark:border-white/15"
            />
          </div>

          <div>
            <label className="block font-medium mb-1">
              Compétences pédagogiques (séparées par des virgules)
            </label>
            <input
              type="text"
              value={form.skillsText}
              onChange={(e) => setForm((f) => ({ ...f, skillsText: e.target.value }))}
              className="w-full px-3 py-2 rounded-[6px] bg-[#F7F7FC] dark:bg-[#19192D] border border-[#1A1A2E]/15 dark:border-white/15"
            />
          </div>

          <div>
            <label className="block font-medium mb-1">Disponibilités indicatives</label>
            <input
              type="text"
              value={form.availability}
              onChange={(e) => setForm((f) => ({ ...f, availability: e.target.value }))}
              className="w-full px-3 py-2 rounded-[6px] bg-[#F7F7FC] dark:bg-[#19192D] border border-[#1A1A2E]/15 dark:border-white/15"
            />
          </div>

          <div>
            <label className="block font-medium mb-1">Biographie professionnelle</label>
            <textarea
              rows={3}
              value={form.bio}
              onChange={(e) => setForm((f) => ({ ...f, bio: e.target.value }))}
              className="w-full px-3 py-2 rounded-[6px] bg-[#F7F7FC] dark:bg-[#19192D] border border-[#1A1A2E]/15 dark:border-white/15"
            />
          </div>
        </form>
      </Modal>

      {/* Assign Trainer to Session Modal */}
      <Modal
        open={Boolean(assignModalTrainer)}
        onClose={() => setAssignModalTrainer(null)}
        title="Assigner le formateur à une session"
        subtitle={assignModalTrainer?.fullName}
        size="md"
        footer={
          <>
            <button
              type="button"
              onClick={() => setAssignModalTrainer(null)}
              className="px-3.5 py-2 text-xs font-medium rounded-[6px] border border-[#1A1A2E]/15 dark:border-white/15"
            >
              Annuler
            </button>
            <button
              type="button"
              disabled={!selectedSessionId}
              onClick={() => {
                if (assignModalTrainer && selectedSessionId) {
                  assignTrainerToSession(selectedSessionId, assignModalTrainer.id);
                  setAssignModalTrainer(null);
                }
              }}
              className="px-4 py-2 text-xs font-medium rounded-[6px] bg-[#5B5BD6] dark:bg-[#8989FF] text-white dark:text-[#19192D] disabled:opacity-50"
            >
              Affecter
            </button>
          </>
        }
      >
        <div className="space-y-3 text-xs">
          <label className="block font-medium">Sélectionner la session à affecter</label>
          <select
            value={selectedSessionId}
            onChange={(e) => setSelectedSessionId(e.target.value)}
            className="w-full px-3 py-2 rounded-[6px] bg-[#F7F7FC] dark:bg-[#19192D] border border-[#1A1A2E]/15 dark:border-white/15"
          >
            {upcomingSessions.map((ses) => (
              <option key={ses.id} value={ses.id}>
                {ses.code} — {ses.name} ({ses.startDate})
              </option>
            ))}
          </select>
        </div>
      </Modal>
    </div>
  );
};
