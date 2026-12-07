import React, { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import {
  Archive,
  ArrowUpDown,
  BookOpen,
  Edit3,
  Eye,
  Plus,
  Search,
} from 'lucide-react';
import { useSkillTrack } from '@/src/context/SkillTrackContext';
import { Training, TrainingLevel, TrainingStatus } from '@/src/types';
import { StatusTag } from '@/src/components/ui/StatusTag';
import { Modal } from '@/src/components/ui/Modal';
import { ConfirmModal } from '@/src/components/feedback/ConfirmModal';
import { EmptyState } from '@/src/components/ui/EmptyState';
import {
  getTrainingParticipantCount,
  getTrainingSessionsCount,
} from '@/src/utils/calculations';
import { formatMGA } from '@/src/utils/format';

const CATEGORIES = [
  'Finance & Gestion',
  'Marketing & Vente',
  'Entrepreneuriat',
  'Pilotage & Méthodes',
  'Outils & Numérique',
  'Management & Transversal',
  'Opérations',
];

const LEVELS: TrainingLevel[] = ['Initiation', 'Intermédiaire', 'Avancé', 'Direction'];
const STATUSES: TrainingStatus[] = ['Active', 'Planifiée', 'Clôturée', 'Archivée'];

type SortField = 'title' | 'durationHours' | 'sessions' | 'participants';

export const TrainingsPage: React.FC = () => {
  const { db, addTraining, updateTraining, archiveTraining } = useSkillTrack();
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();

  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState('all');
  const [sortField, setSortField] = useState<SortField>('title');
  const [sortAsc, setSortAsc] = useState(true);

  const [modalOpen, setModalOpen] = useState(false);
  const [editingTraining, setEditingTraining] = useState<Training | null>(null);
  const [archiveTarget, setArchiveTarget] = useState<Training | null>(null);

  const [form, setForm] = useState({
    code: '',
    title: '',
    description: '',
    category: CATEGORIES[0],
    objectivesText: '',
    targetAudience: '',
    level: 'Intermédiaire' as TrainingLevel,
    durationHours: 18,
    maxParticipants: 16,
    prerequisites: '',
    leadTrainerId: db.trainers[0]?.id ?? '',
    status: 'Planifiée' as TrainingStatus,
    costMGA: 400000,
    skillIds: [] as string[],
  });
  const [formError, setFormError] = useState('');

  const openCreateModal = () => {
    setEditingTraining(null);
    setFormError('');
    setForm({
      code: `FOR-${String(db.trainings.length + 1).padStart(3, '0')}`,
      title: '',
      description: '',
      category: CATEGORIES[0],
      objectivesText: '',
      targetAudience: '',
      level: 'Intermédiaire',
      durationHours: 18,
      maxParticipants: db.preferences.defaultSessionCapacity,
      prerequisites: '',
      leadTrainerId: db.trainers[0]?.id ?? '',
      status: 'Planifiée',
      costMGA: 400000,
      skillIds: [],
    });
    setModalOpen(true);
  };

  useEffect(() => {
    if (searchParams.get('action') === 'new') {
      openCreateModal();
      setSearchParams({}, { replace: true });
    }
  }, [searchParams]);

  const openEditModal = (t: Training) => {
    setEditingTraining(t);
    setFormError('');
    setForm({
      code: t.code,
      title: t.title,
      description: t.description,
      category: t.category,
      objectivesText: t.objectives.join('\n'),
      targetAudience: t.targetAudience,
      level: t.level,
      durationHours: t.durationHours,
      maxParticipants: t.maxParticipants,
      prerequisites: t.prerequisites,
      leadTrainerId: t.leadTrainerId,
      status: t.status,
      costMGA: t.costMGA,
      skillIds: t.skillIds,
    });
    setModalOpen(true);
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.title.trim() || !form.code.trim()) {
      setFormError('Le code et l’intitulé de la formation sont obligatoires.');
      return;
    }
    const objectives = form.objectivesText
      .split('\n')
      .map((l) => l.trim())
      .filter(Boolean);

    const payload = {
      code: form.code.trim(),
      title: form.title.trim(),
      description: form.description.trim() || 'Programme de formation professionnelle.',
      category: form.category,
      objectives: objectives.length > 0 ? objectives : ['Maîtriser les fondamentaux du programme'],
      targetAudience: form.targetAudience.trim() || 'Professionnels et responsables d’activité',
      level: form.level,
      durationHours: Number(form.durationHours) || 14,
      maxParticipants: Number(form.maxParticipants) || 14,
      prerequisites: form.prerequisites.trim() || 'Aucun prérequis spécifique',
      leadTrainerId: form.leadTrainerId,
      status: form.status,
      costMGA: Number(form.costMGA) || 0,
      skillIds: form.skillIds,
    };

    if (editingTraining) {
      updateTraining(editingTraining.id, payload);
    } else {
      addTraining(payload);
    }
    setModalOpen(false);
  };

  const trainersById = useMemo(
    () => new Map(db.trainers.map((t) => [t.id, t])),
    [db.trainers]
  );

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return db.trainings
      .filter((t) => {
        if (categoryFilter !== 'all' && t.category !== categoryFilter) return false;
        if (statusFilter !== 'all' && t.status !== statusFilter) return false;
        if (!q) return true;
        return (
          t.title.toLowerCase().includes(q) ||
          t.code.toLowerCase().includes(q) ||
          t.category.toLowerCase().includes(q)
        );
      })
      .sort((a, b) => {
        let cmp = 0;
        if (sortField === 'title') cmp = a.title.localeCompare(b.title);
        else if (sortField === 'durationHours') cmp = a.durationHours - b.durationHours;
        else if (sortField === 'sessions')
          cmp =
            getTrainingSessionsCount(db.sessions, a) -
            getTrainingSessionsCount(db.sessions, b);
        else if (sortField === 'participants')
          cmp =
            getTrainingParticipantCount(db.enrollments, a.id) -
            getTrainingParticipantCount(db.enrollments, b.id);
        return sortAsc ? cmp : -cmp;
      });
  }, [
    categoryFilter,
    db.enrollments,
    db.sessions,
    db.trainings,
    search,
    sortAsc,
    sortField,
    statusFilter,
  ]);

  const toggleSort = (field: SortField) => {
    if (sortField === field) setSortAsc((v) => !v);
    else {
      setSortField(field);
      setSortAsc(true);
    }
  };

  return (
    <div className="space-y-4">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-[#1A1A2E] dark:text-[#F0F0FA]">
            Formations
          </h1>
          <p className="text-xs text-[#5A5B75] dark:text-[#A9ABC4] mt-0.5">
            Catalogue des programmes, objectifs pédagogiques, formateurs référents et capacités
          </p>
        </div>
        <button
          type="button"
          onClick={openCreateModal}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium rounded-[6px] bg-[#5B5BD6] dark:bg-[#8989FF] text-white dark:text-[#19192D] hover:bg-[#4A4AC2] transition-colors"
        >
          <Plus className="w-3.5 h-3.5" />
          <span>Créer une formation</span>
        </button>
      </div>

      {/* Filter Bar */}
      <div className="bg-white dark:bg-[#292943] border border-[#1A1A2E]/10 dark:border-white/10 rounded-[6px] p-3 flex flex-wrap items-center gap-3">
        <div className="relative flex-1 min-w-[220px]">
          <Search className="w-3.5 h-3.5 text-[#5A5B75] dark:text-[#A9ABC4] absolute left-2.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Rechercher par intitulé, code ou catégorie..."
            className="w-full pl-8 pr-3 py-1.5 text-xs rounded-[6px] bg-[#F7F7FC] dark:bg-[#19192D] border border-[#1A1A2E]/12 dark:border-white/12 text-[#1A1A2E] dark:text-[#F0F0FA] focus:outline-none focus:border-[#5B5BD6]"
          />
        </div>

        <select
          value={categoryFilter}
          onChange={(e) => setCategoryFilter(e.target.value)}
          className="px-3 py-1.5 text-xs rounded-[6px] bg-[#F7F7FC] dark:bg-[#19192D] border border-[#1A1A2E]/12 dark:border-white/12 text-[#1A1A2E] dark:text-[#F0F0FA]"
        >
          <option value="all">Toutes les catégories</option>
          {CATEGORIES.map((c) => (
            <option key={c} value={c}>
              {c}
            </option>
          ))}
        </select>

        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="px-3 py-1.5 text-xs rounded-[6px] bg-[#F7F7FC] dark:bg-[#19192D] border border-[#1A1A2E]/12 dark:border-white/12 text-[#1A1A2E] dark:text-[#F0F0FA]"
        >
          <option value="all">Tous les statuts</option>
          {STATUSES.map((s) => (
            <option key={s} value={s}>
              {s}
            </option>
          ))}
        </select>
      </div>

      {/* Trainings Table */}
      {filtered.length === 0 ? (
        <EmptyState
          icon={BookOpen}
          title="Aucune formation trouvée"
          description="Aucun programme ne correspond aux critères sélectionnés."
          actionLabel="Réinitialiser les filtres"
          onAction={() => {
            setSearch('');
            setCategoryFilter('all');
            setStatusFilter('all');
          }}
        />
      ) : (
        <div className="bg-white dark:bg-[#292943] border border-[#1A1A2E]/10 dark:border-white/10 rounded-[6px] overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-[#1A1A2E]/10 dark:border-white/10 bg-[#F7F7FC] dark:bg-[#22223A] text-[11px] font-semibold text-[#5A5B75] dark:text-[#A9ABC4]">
                  <th className="py-2.5 px-4">
                    <button
                      type="button"
                      onClick={() => toggleSort('title')}
                      className="inline-flex items-center gap-1 hover:text-[#1A1A2E] dark:hover:text-white"
                    >
                      <span>Intitulé</span>
                      <ArrowUpDown className="w-3 h-3" />
                    </button>
                  </th>
                  <th className="py-2.5 px-3">Catégorie</th>
                  <th className="py-2.5 px-3 text-right">
                    <button
                      type="button"
                      onClick={() => toggleSort('durationHours')}
                      className="inline-flex items-center gap-1 hover:text-[#1A1A2E] dark:hover:text-white"
                    >
                      <span>Durée</span>
                      <ArrowUpDown className="w-3 h-3" />
                    </button>
                  </th>
                  <th className="py-2.5 px-3">Formateur principal</th>
                  <th className="py-2.5 px-3 text-right">
                    <button
                      type="button"
                      onClick={() => toggleSort('sessions')}
                      className="inline-flex items-center gap-1 hover:text-[#1A1A2E] dark:hover:text-white"
                    >
                      <span>Sessions</span>
                      <ArrowUpDown className="w-3 h-3" />
                    </button>
                  </th>
                  <th className="py-2.5 px-3 text-right">
                    <button
                      type="button"
                      onClick={() => toggleSort('participants')}
                      className="inline-flex items-center gap-1 hover:text-[#1A1A2E] dark:hover:text-white"
                    >
                      <span>Participants</span>
                      <ArrowUpDown className="w-3 h-3" />
                    </button>
                  </th>
                  <th className="py-2.5 px-3">Statut</th>
                  <th className="py-2.5 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#1A1A2E]/8 dark:divide-white/8 text-xs">
                {filtered.map((t) => {
                  const trainer = trainersById.get(t.leadTrainerId);
                  const sesCount = getTrainingSessionsCount(db.sessions, t);
                  const partCount = getTrainingParticipantCount(db.enrollments, t.id);

                  return (
                    <tr
                      key={t.id}
                      className="hover:bg-[#F7F7FC] dark:hover:bg-white/5 transition-colors"
                    >
                      <td className="py-3 px-4">
                        <Link
                          to={`/formations/${t.id}`}
                          className="font-semibold text-[#1A1A2E] dark:text-[#F0F0FA] hover:text-[#5B5BD6] dark:hover:text-[#8989FF]"
                        >
                          {t.title}
                        </Link>
                        <div className="text-[11px] text-[#5A5B75] dark:text-[#A9ABC4] mt-0.5 flex items-center gap-1.5">
                          <span className="font-mono-tabular">{t.code}</span>
                          <span>·</span>
                          <span>{t.level}</span>
                          <span>·</span>
                          <span className="tabular-nums">{formatMGA(t.costMGA)}</span>
                        </div>
                      </td>
                      <td className="py-3 px-3 text-[#5A5B75] dark:text-[#A9ABC4] whitespace-nowrap">
                        {t.category}
                      </td>
                      <td className="py-3 px-3 text-right font-mono-tabular whitespace-nowrap text-[#1A1A2E] dark:text-[#F0F0FA]">
                        {t.durationHours} h
                      </td>
                      <td className="py-3 px-3 whitespace-nowrap text-[#1A1A2E] dark:text-[#F0F0FA]">
                        {trainer?.fullName ?? '—'}
                      </td>
                      <td className="py-3 px-3 text-right font-mono-tabular font-semibold text-[#1A1A2E] dark:text-[#F0F0FA]">
                        {sesCount}
                      </td>
                      <td className="py-3 px-3 text-right font-mono-tabular font-semibold text-[#1A1A2E] dark:text-[#F0F0FA]">
                        {partCount}
                      </td>
                      <td className="py-3 px-3">
                        <StatusTag status={t.status} compact />
                      </td>
                      <td className="py-3 px-4 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => navigate(`/formations/${t.id}`)}
                            title="Consulter la fiche"
                            className="p-1.5 rounded-[4px] text-[#5A5B75] dark:text-[#A9ABC4] hover:bg-[#E7E7FA] dark:hover:bg-white/10 hover:text-[#5B5BD6] dark:hover:text-[#8989FF]"
                          >
                            <Eye className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => openEditModal(t)}
                            title="Modifier"
                            className="p-1.5 rounded-[4px] text-[#5A5B75] dark:text-[#A9ABC4] hover:bg-[#E7E7FA] dark:hover:bg-white/10 hover:text-[#5B5BD6] dark:hover:text-[#8989FF]"
                          >
                            <Edit3 className="w-3.5 h-3.5" />
                          </button>
                          {t.status !== 'Archivée' && (
                            <button
                              type="button"
                              onClick={() => setArchiveTarget(t)}
                              title="Archiver"
                              className="p-1.5 rounded-[4px] text-[#5A5B75] dark:text-[#A9ABC4] hover:bg-[#B85E65]/12 hover:text-[#B85E65]"
                            >
                              <Archive className="w-3.5 h-3.5" />
                            </button>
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
        title={editingTraining ? 'Modifier la formation' : 'Créer une formation'}
        subtitle="Renseignez les informations pédagogiques et organisationnelles du programme"
        size="xl"
        footer={
          <>
            <button
              type="button"
              onClick={() => setModalOpen(false)}
              className="px-3.5 py-2 text-xs font-medium rounded-[6px] border border-[#1A1A2E]/15 dark:border-white/15 text-[#1A1A2E] dark:text-[#F0F0FA]"
            >
              Annuler
            </button>
            <button
              type="submit"
              form="training-form"
              className="px-4 py-2 text-xs font-medium rounded-[6px] bg-[#5B5BD6] dark:bg-[#8989FF] text-white dark:text-[#19192D]"
            >
              {editingTraining ? 'Enregistrer les modifications' : 'Créer la formation'}
            </button>
          </>
        }
      >
        <form id="training-form" onSubmit={handleSave} className="space-y-4">
          {formError && (
            <div className="p-2.5 rounded-[6px] bg-[#B85E65]/12 border border-[#B85E65]/30 text-xs text-[#B85E65]">
              {formError}
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-medium text-[#1A1A2E] dark:text-[#F0F0FA] mb-1">
                Code formation *
              </label>
              <input
                type="text"
                required
                value={form.code}
                onChange={(e) => setForm((f) => ({ ...f, code: e.target.value }))}
                className="w-full px-3 py-2 text-xs rounded-[6px] bg-[#F7F7FC] dark:bg-[#19192D] border border-[#1A1A2E]/15 dark:border-white/15"
              />
            </div>
            <div className="sm:col-span-2">
              <label className="block text-xs font-medium text-[#1A1A2E] dark:text-[#F0F0FA] mb-1">
                Intitulé du programme *
              </label>
              <input
                type="text"
                required
                value={form.title}
                onChange={(e) => setForm((f) => ({ ...f, title: e.target.value }))}
                placeholder="Ex. Gestion budgétaire pour PME"
                className="w-full px-3 py-2 text-xs rounded-[6px] bg-[#F7F7FC] dark:bg-[#19192D] border border-[#1A1A2E]/15 dark:border-white/15"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-[#1A1A2E] dark:text-[#F0F0FA] mb-1">
              Description
            </label>
            <textarea
              rows={2}
              value={form.description}
              onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))}
              className="w-full px-3 py-2 text-xs rounded-[6px] bg-[#F7F7FC] dark:bg-[#19192D] border border-[#1A1A2E]/15 dark:border-white/15"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-medium text-[#1A1A2E] dark:text-[#F0F0FA] mb-1">
                Catégorie
              </label>
              <select
                value={form.category}
                onChange={(e) => setForm((f) => ({ ...f, category: e.target.value }))}
                className="w-full px-3 py-2 text-xs rounded-[6px] bg-[#F7F7FC] dark:bg-[#19192D] border border-[#1A1A2E]/15 dark:border-white/15"
              >
                {CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-[#1A1A2E] dark:text-[#F0F0FA] mb-1">
                Niveau
              </label>
              <select
                value={form.level}
                onChange={(e) =>
                  setForm((f) => ({ ...f, level: e.target.value as TrainingLevel }))
                }
                className="w-full px-3 py-2 text-xs rounded-[6px] bg-[#F7F7FC] dark:bg-[#19192D] border border-[#1A1A2E]/15 dark:border-white/15"
              >
                {LEVELS.map((l) => (
                  <option key={l} value={l}>
                    {l}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-[#1A1A2E] dark:text-[#F0F0FA] mb-1">
                Statut
              </label>
              <select
                value={form.status}
                onChange={(e) =>
                  setForm((f) => ({ ...f, status: e.target.value as TrainingStatus }))
                }
                className="w-full px-3 py-2 text-xs rounded-[6px] bg-[#F7F7FC] dark:bg-[#19192D] border border-[#1A1A2E]/15 dark:border-white/15"
              >
                {STATUSES.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
            <div>
              <label className="block text-xs font-medium text-[#1A1A2E] dark:text-[#F0F0FA] mb-1">
                Durée totale (h)
              </label>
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
            <div>
              <label className="block text-xs font-medium text-[#1A1A2E] dark:text-[#F0F0FA] mb-1">
                Capacité max
              </label>
              <input
                type="number"
                min={1}
                value={form.maxParticipants}
                onChange={(e) =>
                  setForm((f) => ({ ...f, maxParticipants: Number(e.target.value) }))
                }
                className="w-full px-3 py-2 text-xs rounded-[6px] bg-[#F7F7FC] dark:bg-[#19192D] border border-[#1A1A2E]/15 dark:border-white/15"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#1A1A2E] dark:text-[#F0F0FA] mb-1">
                Coût indicatif (MGA)
              </label>
              <input
                type="number"
                min={0}
                step={10000}
                value={form.costMGA}
                onChange={(e) =>
                  setForm((f) => ({ ...f, costMGA: Number(e.target.value) }))
                }
                className="w-full px-3 py-2 text-xs rounded-[6px] bg-[#F7F7FC] dark:bg-[#19192D] border border-[#1A1A2E]/15 dark:border-white/15"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#1A1A2E] dark:text-[#F0F0FA] mb-1">
                Formateur principal
              </label>
              <select
                value={form.leadTrainerId}
                onChange={(e) =>
                  setForm((f) => ({ ...f, leadTrainerId: e.target.value }))
                }
                className="w-full px-3 py-2 text-xs rounded-[6px] bg-[#F7F7FC] dark:bg-[#19192D] border border-[#1A1A2E]/15 dark:border-white/15"
              >
                {db.trainers.map((tr) => (
                  <option key={tr.id} value={tr.id}>
                    {tr.fullName}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-[#1A1A2E] dark:text-[#F0F0FA] mb-1">
                Public cible
              </label>
              <input
                type="text"
                value={form.targetAudience}
                onChange={(e) =>
                  setForm((f) => ({ ...f, targetAudience: e.target.value }))
                }
                className="w-full px-3 py-2 text-xs rounded-[6px] bg-[#F7F7FC] dark:bg-[#19192D] border border-[#1A1A2E]/15 dark:border-white/15"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#1A1A2E] dark:text-[#F0F0FA] mb-1">
                Prérequis
              </label>
              <input
                type="text"
                value={form.prerequisites}
                onChange={(e) =>
                  setForm((f) => ({ ...f, prerequisites: e.target.value }))
                }
                className="w-full px-3 py-2 text-xs rounded-[6px] bg-[#F7F7FC] dark:bg-[#19192D] border border-[#1A1A2E]/15 dark:border-white/15"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-[#1A1A2E] dark:text-[#F0F0FA] mb-1">
              Objectifs pédagogiques (un par ligne)
            </label>
            <textarea
              rows={3}
              value={form.objectivesText}
              onChange={(e) =>
                setForm((f) => ({ ...f, objectivesText: e.target.value }))
              }
              placeholder="Ex. Construire un budget prévisionnel annuel..."
              className="w-full px-3 py-2 text-xs rounded-[6px] bg-[#F7F7FC] dark:bg-[#19192D] border border-[#1A1A2E]/15 dark:border-white/15"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-[#1A1A2E] dark:text-[#F0F0FA] mb-1.5">
              Compétences développées
            </label>
            <div className="flex flex-wrap gap-2">
              {db.skills.map((sk) => {
                const checked = form.skillIds.includes(sk.id);
                return (
                  <button
                    key={sk.id}
                    type="button"
                    onClick={() =>
                      setForm((f) => ({
                        ...f,
                        skillIds: checked
                          ? f.skillIds.filter((id) => id !== sk.id)
                          : [...f.skillIds, sk.id],
                      }))
                    }
                    className={`px-2.5 py-1 text-xs rounded-[4px] border transition-colors ${
                      checked
                        ? 'bg-[#E7E7FA] dark:bg-[#8989FF]/20 border-[#5B5BD6] text-[#5B5BD6] dark:text-[#8989FF] font-medium'
                        : 'bg-[#F7F7FC] dark:bg-[#19192D] border-[#1A1A2E]/12 dark:border-white/12 text-[#5A5B75] dark:text-[#A9ABC4]'
                    }`}
                  >
                    {sk.name}
                  </button>
                );
              })}
            </div>
          </div>
        </form>
      </Modal>

      {/* Archive Confirmation */}
      <ConfirmModal
        open={Boolean(archiveTarget)}
        onClose={() => setArchiveTarget(null)}
        onConfirm={() => {
          if (archiveTarget) archiveTraining(archiveTarget.id);
        }}
        title="Archiver la formation"
        message={`Souhaitez-vous archiver le programme « ${archiveTarget?.title} » ? Les sessions passées et résultats associés seront conservés.`}
        confirmLabel="Archiver"
        danger
      />
    </div>
  );
};
