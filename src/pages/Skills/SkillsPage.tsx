import React, { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Award, Edit3, Info, Plus, Search } from 'lucide-react';
import { useSkillTrack } from '@/src/context/SkillTrackContext';
import { Modal } from '@/src/components/ui/Modal';
import { formatDateFR } from '@/src/utils/format';

export const SkillsPage: React.FC = () => {
  const { db, addSkill, upsertParticipantSkill } = useSkillTrack();
  const [tab, setTab] = useState<'tracking' | 'catalog'>('tracking');
  const [search, setSearch] = useState('');
  const [skillFilter, setSkillFilter] = useState('all');

  const [trackModalOpen, setTrackModalOpen] = useState(false);
  const [trackForm, setTrackForm] = useState({
    participantId: db.participants[0]?.id ?? '',
    skillId: db.skills[0]?.id ?? '',
    initialLevel: 2,
    currentLevel: 3,
    targetLevel: 4,
    trainerComment: '',
  });

  const [skillModalOpen, setSkillModalOpen] = useState(false);
  const [skillForm, setSkillForm] = useState({
    name: '',
    description: '',
    category: 'Finance & Gestion',
    expectedLevel: 4,
    trainingIds: [] as string[],
  });

  const filteredTracking = useMemo(() => {
    const q = search.trim().toLowerCase();
    return db.participantSkills.filter((ps) => {
      if (skillFilter !== 'all' && ps.skillId !== skillFilter) return false;
      if (!q) return true;
      const p = db.participants.find((x) => x.id === ps.participantId);
      const sk = db.skills.find((x) => x.id === ps.skillId);
      return (
        (p?.fullName.toLowerCase().includes(q) ?? false) ||
        (sk?.name.toLowerCase().includes(q) ?? false)
      );
    });
  }, [db.participantSkills, db.participants, db.skills, search, skillFilter]);

  const handleSaveTracking = (e: React.FormEvent) => {
    e.preventDefault();
    upsertParticipantSkill(trackForm);
    setTrackModalOpen(false);
  };

  const handleSaveSkill = (e: React.FormEvent) => {
    e.preventDefault();
    if (!skillForm.name.trim()) return;
    addSkill({
      name: skillForm.name.trim(),
      description: skillForm.description.trim(),
      category: skillForm.category,
      expectedLevel: Number(skillForm.expectedLevel) || 4,
      trainingIds: skillForm.trainingIds,
    });
    setSkillModalOpen(false);
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-[#1A1A2E] dark:text-[#F0F0FA]">
            Suivi des compétences
          </h1>
          <p className="text-xs text-[#5A5B75] dark:text-[#A9ABC4] mt-0.5">
            Progression des niveaux individuels observés par les formateurs (échelle 1 à 5)
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setSkillModalOpen(true)}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium rounded-[6px] border border-[#1A1A2E]/15 dark:border-white/15 bg-white dark:bg-[#292943]"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Nouvelle compétence</span>
          </button>
          <button
            type="button"
            onClick={() => {
              setTrackForm({
                participantId: db.participants[0]?.id ?? '',
                skillId: db.skills[0]?.id ?? '',
                initialLevel: 2,
                currentLevel: 3,
                targetLevel: 4,
                trainerComment: '',
              });
              setTrackModalOpen(true);
            }}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium rounded-[6px] bg-[#5B5BD6] dark:bg-[#8989FF] text-white dark:text-[#19192D]"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Évaluer une compétence</span>
          </button>
        </div>
      </div>

      {/* Methodological Disclaimer */}
      <div className="p-3 rounded-[6px] bg-white dark:bg-[#292943] border border-[#1A1A2E]/10 dark:border-white/10 text-xs text-[#5A5B75] dark:text-[#A9ABC4] flex items-center gap-2">
        <Info className="w-4 h-4 text-[#5C83AD] shrink-0" />
        <span>
          Les niveaux affichés reflètent l’observation pédagogique en formation (positionnement
          initial, niveau actuel, niveau cible) et ne constituent pas une certification officielle.
        </span>
      </div>

      {/* Tabs */}
      <div className="flex items-center gap-1 border-b border-[#1A1A2E]/10 dark:border-white/10">
        <button
          type="button"
          onClick={() => setTab('tracking')}
          className={`px-3.5 py-2.5 text-xs font-medium border-b-2 ${
            tab === 'tracking'
              ? 'border-[#5B5BD6] dark:border-[#8989FF] text-[#5B5BD6] dark:text-[#8989FF]'
              : 'border-transparent text-[#5A5B75] dark:text-[#A9ABC4]'
          }`}
        >
          Progression des participants ({db.participantSkills.length})
        </button>
        <button
          type="button"
          onClick={() => setTab('catalog')}
          className={`px-3.5 py-2.5 text-xs font-medium border-b-2 ${
            tab === 'catalog'
              ? 'border-[#5B5BD6] dark:border-[#8989FF] text-[#5B5BD6] dark:text-[#8989FF]'
              : 'border-transparent text-[#5A5B75] dark:text-[#A9ABC4]'
          }`}
        >
          Référentiel ({db.skills.length})
        </button>
      </div>

      {tab === 'tracking' ? (
        <>
          <div className="bg-white dark:bg-[#292943] border border-[#1A1A2E]/10 dark:border-white/10 rounded-[6px] p-3 flex flex-wrap items-center gap-3">
            <div className="relative flex-1 min-w-[200px]">
              <Search className="w-3.5 h-3.5 text-[#5A5B75] absolute left-2.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Rechercher un participant ou une compétence..."
                className="w-full pl-8 pr-3 py-1.5 text-xs rounded-[6px] bg-[#F7F7FC] dark:bg-[#19192D] border border-[#1A1A2E]/12 dark:border-white/12"
              />
            </div>
            <select
              value={skillFilter}
              onChange={(e) => setSkillFilter(e.target.value)}
              className="px-3 py-1.5 text-xs rounded-[6px] bg-[#F7F7FC] dark:bg-[#19192D] border border-[#1A1A2E]/12 dark:border-white/12"
            >
              <option value="all">Toutes les compétences</option>
              {db.skills.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name}
                </option>
              ))}
            </select>
          </div>

          <div className="bg-white dark:bg-[#292943] border border-[#1A1A2E]/10 dark:border-white/10 rounded-[6px] overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="border-b border-[#1A1A2E]/10 dark:border-white/10 bg-[#F7F7FC] dark:bg-[#22223A] text-[11px] font-semibold text-[#5A5B75] dark:text-[#A9ABC4]">
                    <th className="py-2.5 px-4">Participant</th>
                    <th className="py-2.5 px-3">Compétence</th>
                    <th className="py-2.5 px-3">Progression (Initial → Actuel / Cible)</th>
                    <th className="py-2.5 px-3">Date</th>
                    <th className="py-2.5 px-3">Commentaire formateur</th>
                    <th className="py-2.5 px-4 text-right">Modifier</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#1A1A2E]/8 dark:divide-white/8">
                  {filteredTracking.map((ps) => {
                    const p = db.participants.find((x) => x.id === ps.participantId);
                    const sk = db.skills.find((x) => x.id === ps.skillId);
                    const pct = Math.min(100, Math.round((ps.currentLevel / 5) * 100));
                    const reached = ps.currentLevel >= ps.targetLevel;

                    return (
                      <tr key={ps.id} className="hover:bg-[#F7F7FC] dark:hover:bg-white/5">
                        <td className="py-2.5 px-4">
                          <Link
                            to={`/participants/${ps.participantId}`}
                            className="font-semibold hover:text-[#5B5BD6] dark:hover:text-[#8989FF]"
                          >
                            {p?.fullName ?? ps.participantId}
                          </Link>
                          <div className="text-[11px] text-[#5A5B75] dark:text-[#A9ABC4]">
                            {p?.organization}
                          </div>
                        </td>
                        <td className="py-2.5 px-3 font-medium">
                          {sk?.name ?? ps.skillId}
                        </td>
                        <td className="py-2.5 px-3 min-w-[210px]">
                          <div className="flex items-center justify-between text-[11px] font-mono-tabular mb-1">
                            <span>
                              Initial {ps.initialLevel} →{' '}
                              <strong className="text-[#5B5BD6] dark:text-[#8989FF]">
                                Actuel {ps.currentLevel}/5
                              </strong>
                            </span>
                            <span
                              className={
                                reached ? 'text-[#43866C] font-semibold' : 'text-[#5A5B75]'
                              }
                            >
                              Cible {ps.targetLevel}/5
                            </span>
                          </div>
                          <div className="h-1.5 w-full rounded-[2px] bg-[#E7E7FA] dark:bg-white/10 overflow-hidden">
                            <div
                              className={`h-full rounded-[2px] ${
                                reached
                                  ? 'bg-[#43866C]'
                                  : 'bg-[#5B5BD6] dark:bg-[#8989FF]'
                              }`}
                              style={{ width: `${pct}%` }}
                            />
                          </div>
                        </td>
                        <td className="py-2.5 px-3 tabular-nums whitespace-nowrap">
                          {formatDateFR(ps.evaluatedAt)}
                        </td>
                        <td className="py-2.5 px-3 text-[#5A5B75] dark:text-[#A9ABC4] max-w-[220px] truncate">
                          {ps.trainerComment || '—'}
                        </td>
                        <td className="py-2.5 px-4 text-right">
                          <button
                            type="button"
                            onClick={() => {
                              setTrackForm({
                                participantId: ps.participantId,
                                skillId: ps.skillId,
                                initialLevel: ps.initialLevel,
                                currentLevel: ps.currentLevel,
                                targetLevel: ps.targetLevel,
                                trainerComment: ps.trainerComment,
                              });
                              setTrackModalOpen(true);
                            }}
                            className="p-1.5 rounded-[4px] text-[#5A5B75] hover:bg-[#E7E7FA] dark:hover:bg-white/10 hover:text-[#5B5BD6]"
                          >
                            <Edit3 className="w-3.5 h-3.5" />
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {db.skills.map((sk) => {
            const linkedTrainings = db.trainings.filter((t) =>
              sk.trainingIds.includes(t.id)
            );
            return (
              <div
                key={sk.id}
                className="bg-white dark:bg-[#292943] border border-[#1A1A2E]/10 dark:border-white/10 rounded-[6px] p-4 space-y-2"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <Award className="w-4 h-4 text-[#5B5BD6] dark:text-[#8989FF] shrink-0" />
                    <h3 className="text-sm font-semibold">{sk.name}</h3>
                  </div>
                  <span className="text-[11px] font-mono-tabular font-semibold text-[#5B5BD6] dark:text-[#8989FF]">
                    Niveau attendu {sk.expectedLevel}/5
                  </span>
                </div>
                <div className="text-[11px] text-[#5A5B75] dark:text-[#A9ABC4]">
                  {sk.category}
                </div>
                <p className="text-xs text-[#1A1A2E] dark:text-[#F0F0FA]">
                  {sk.description}
                </p>
                <div className="pt-2 border-t border-[#1A1A2E]/8 dark:border-white/8 text-[11px] text-[#5A5B75] dark:text-[#A9ABC4]">
                  Formations associées :{' '}
                  {linkedTrainings.length > 0
                    ? linkedTrainings.map((t) => t.title).join(', ')
                    : 'Aucune'}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Update Participant Skill Modal */}
      <Modal
        open={trackModalOpen}
        onClose={() => setTrackModalOpen(false)}
        title="Mettre à jour le suivi de compétence"
        size="md"
        footer={
          <>
            <button
              type="button"
              onClick={() => setTrackModalOpen(false)}
              className="px-3.5 py-2 text-xs font-medium rounded-[6px] border border-[#1A1A2E]/15 dark:border-white/15"
            >
              Annuler
            </button>
            <button
              type="submit"
              form="track-skill-form"
              className="px-4 py-2 text-xs font-medium rounded-[6px] bg-[#5B5BD6] dark:bg-[#8989FF] text-white dark:text-[#19192D]"
            >
              Enregistrer
            </button>
          </>
        }
      >
        <form id="track-skill-form" onSubmit={handleSaveTracking} className="space-y-3 text-xs">
          <div>
            <label className="block font-medium mb-1">Participant</label>
            <select
              value={trackForm.participantId}
              onChange={(e) =>
                setTrackForm((f) => ({ ...f, participantId: e.target.value }))
              }
              className="w-full px-3 py-2 rounded-[6px] bg-[#F7F7FC] dark:bg-[#19192D] border border-[#1A1A2E]/15 dark:border-white/15"
            >
              {db.participants.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.fullName}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block font-medium mb-1">Compétence</label>
            <select
              value={trackForm.skillId}
              onChange={(e) => setTrackForm((f) => ({ ...f, skillId: e.target.value }))}
              className="w-full px-3 py-2 rounded-[6px] bg-[#F7F7FC] dark:bg-[#19192D] border border-[#1A1A2E]/15 dark:border-white/15"
            >
              {db.skills.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name}
                </option>
              ))}
            </select>
          </div>
          <div className="grid grid-cols-3 gap-3">
            <div>
              <label className="block font-medium mb-1">Initial (1–5)</label>
              <input
                type="number"
                min={1}
                max={5}
                value={trackForm.initialLevel}
                onChange={(e) =>
                  setTrackForm((f) => ({ ...f, initialLevel: Number(e.target.value) }))
                }
                className="w-full px-3 py-2 rounded-[6px] bg-[#F7F7FC] dark:bg-[#19192D] border border-[#1A1A2E]/15 dark:border-white/15 font-mono-tabular"
              />
            </div>
            <div>
              <label className="block font-medium mb-1">Actuel (1–5)</label>
              <input
                type="number"
                min={1}
                max={5}
                value={trackForm.currentLevel}
                onChange={(e) =>
                  setTrackForm((f) => ({ ...f, currentLevel: Number(e.target.value) }))
                }
                className="w-full px-3 py-2 rounded-[6px] bg-[#F7F7FC] dark:bg-[#19192D] border border-[#1A1A2E]/15 dark:border-white/15 font-mono-tabular"
              />
            </div>
            <div>
              <label className="block font-medium mb-1">Cible (1–5)</label>
              <input
                type="number"
                min={1}
                max={5}
                value={trackForm.targetLevel}
                onChange={(e) =>
                  setTrackForm((f) => ({ ...f, targetLevel: Number(e.target.value) }))
                }
                className="w-full px-3 py-2 rounded-[6px] bg-[#F7F7FC] dark:bg-[#19192D] border border-[#1A1A2E]/15 dark:border-white/15 font-mono-tabular"
              />
            </div>
          </div>
          <div>
            <label className="block font-medium mb-1">Commentaire du formateur</label>
            <textarea
              rows={2}
              value={trackForm.trainerComment}
              onChange={(e) =>
                setTrackForm((f) => ({ ...f, trainerComment: e.target.value }))
              }
              className="w-full px-3 py-2 rounded-[6px] bg-[#F7F7FC] dark:bg-[#19192D] border border-[#1A1A2E]/15 dark:border-white/15"
            />
          </div>
        </form>
      </Modal>

      {/* Add Skill to Catalog Modal */}
      <Modal
        open={skillModalOpen}
        onClose={() => setSkillModalOpen(false)}
        title="Ajouter une compétence au référentiel"
        size="md"
        footer={
          <>
            <button
              type="button"
              onClick={() => setSkillModalOpen(false)}
              className="px-3.5 py-2 text-xs font-medium rounded-[6px] border border-[#1A1A2E]/15 dark:border-white/15"
            >
              Annuler
            </button>
            <button
              type="submit"
              form="add-skill-form"
              className="px-4 py-2 text-xs font-medium rounded-[6px] bg-[#5B5BD6] dark:bg-[#8989FF] text-white dark:text-[#19192D]"
            >
              Créer
            </button>
          </>
        }
      >
        <form id="add-skill-form" onSubmit={handleSaveSkill} className="space-y-3 text-xs">
          <div>
            <label className="block font-medium mb-1">Nom de la compétence *</label>
            <input
              type="text"
              required
              value={skillForm.name}
              onChange={(e) => setSkillForm((f) => ({ ...f, name: e.target.value }))}
              className="w-full px-3 py-2 rounded-[6px] bg-[#F7F7FC] dark:bg-[#19192D] border border-[#1A1A2E]/15 dark:border-white/15"
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block font-medium mb-1">Catégorie</label>
              <input
                type="text"
                value={skillForm.category}
                onChange={(e) =>
                  setSkillForm((f) => ({ ...f, category: e.target.value }))
                }
                className="w-full px-3 py-2 rounded-[6px] bg-[#F7F7FC] dark:bg-[#19192D] border border-[#1A1A2E]/15 dark:border-white/15"
              />
            </div>
            <div>
              <label className="block font-medium mb-1">Niveau attendu (1–5)</label>
              <input
                type="number"
                min={1}
                max={5}
                value={skillForm.expectedLevel}
                onChange={(e) =>
                  setSkillForm((f) => ({
                    ...f,
                    expectedLevel: Number(e.target.value),
                  }))
                }
                className="w-full px-3 py-2 rounded-[6px] bg-[#F7F7FC] dark:bg-[#19192D] border border-[#1A1A2E]/15 dark:border-white/15"
              />
            </div>
          </div>
          <div>
            <label className="block font-medium mb-1">Description</label>
            <textarea
              rows={2}
              value={skillForm.description}
              onChange={(e) =>
                setSkillForm((f) => ({ ...f, description: e.target.value }))
              }
              className="w-full px-3 py-2 rounded-[6px] bg-[#F7F7FC] dark:bg-[#19192D] border border-[#1A1A2E]/15 dark:border-white/15"
            />
          </div>
        </form>
      </Modal>
    </div>
  );
};
