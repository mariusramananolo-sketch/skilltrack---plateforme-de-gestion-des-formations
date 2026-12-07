import React, { useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { FileText, Info, Plus, Search, Trash2 } from 'lucide-react';
import { useSkillTrack } from '@/src/context/SkillTrackContext';
import { DocumentItem, DocumentType } from '@/src/types';
import { Modal } from '@/src/components/ui/Modal';
import { ConfirmModal } from '@/src/components/feedback/ConfirmModal';
import { EmptyState } from '@/src/components/ui/EmptyState';
import { formatDateFR } from '@/src/utils/format';

const DOC_TYPES: DocumentType[] = [
  'Support de formation',
  'Présentation',
  'Exercice',
  'Document pédagogique',
  'Attestation',
  'Certificat',
  'Rapport',
];

export const DocumentsPage: React.FC = () => {
  const { db, addDocument, deleteDocument } = useSkillTrack();
  const [searchParams, setSearchParams] = useSearchParams();

  const [search, setSearch] = useState('');
  const [typeFilter, setTypeFilter] = useState('all');
  const [trainingFilter, setTrainingFilter] = useState('all');

  const [modalOpen, setModalOpen] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<DocumentItem | null>(null);

  const [form, setForm] = useState({
    name: '',
    type: 'Support de formation' as DocumentType,
    category: 'Finance & Gestion',
    trainingId: db.trainings[0]?.id ?? '',
    sessionId: '',
    author: db.userProfile.fullName,
    fileSize: '850 Ko',
    notes: '',
  });

  useEffect(() => {
    if (searchParams.get('action') === 'new') {
      setModalOpen(true);
      setSearchParams({}, { replace: true });
    }
  }, [searchParams]);

  const handleFilePick = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const sizeKB = Math.max(1, Math.round(file.size / 1024));
    const formattedSize =
      sizeKB > 1024 ? `${(sizeKB / 1024).toFixed(1)} Mo` : `${sizeKB} Ko`;
    setForm((f) => ({
      ...f,
      name: f.name || file.name,
      fileSize: formattedSize,
    }));
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.name.trim()) return;
    addDocument({
      name: form.name.trim(),
      type: form.type,
      category: form.category,
      trainingId: form.trainingId || undefined,
      sessionId: form.sessionId || undefined,
      author: form.author.trim() || db.userProfile.fullName,
      fileSize: form.fileSize,
      notes: form.notes.trim() || undefined,
      isLocalDemoFile: true,
    });
    setModalOpen(false);
    setForm((f) => ({ ...f, name: '', notes: '' }));
  };

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return db.documents.filter((doc) => {
      if (typeFilter !== 'all' && doc.type !== typeFilter) return false;
      if (trainingFilter !== 'all' && doc.trainingId !== trainingFilter) return false;
      if (!q) return true;
      return (
        doc.name.toLowerCase().includes(q) ||
        doc.author.toLowerCase().includes(q) ||
        doc.category.toLowerCase().includes(q)
      );
    });
  }, [db.documents, search, trainingFilter, typeFilter]);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-[#1A1A2E] dark:text-[#F0F0FA]">
            Documents & Supports
          </h1>
          <p className="text-xs text-[#5A5B75] dark:text-[#A9ABC4] mt-0.5">
            Supports pédagogiques, exercices, attestations et rapports associés aux formations
          </p>
        </div>
        <button
          type="button"
          onClick={() => setModalOpen(true)}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium rounded-[6px] bg-[#5B5BD6] dark:bg-[#8989FF] text-white dark:text-[#19192D]"
        >
          <Plus className="w-3.5 h-3.5" />
          <span>Ajouter un document</span>
        </button>
      </div>

      {/* Explicit LocalStorage Limit Notice */}
      <div className="p-3 rounded-[6px] bg-white dark:bg-[#292943] border border-[#1A1A2E]/10 dark:border-white/10 text-xs text-[#5A5B75] dark:text-[#A9ABC4] flex items-center gap-2">
        <Info className="w-4 h-4 text-[#5C83AD] shrink-0" />
        <span>
          Stockage local de démonstration : les métadonnées des documents ajoutés sont
          conservées dans votre navigateur (LocalStorage), sans hébergement cloud ni transfert
          vers un serveur distant.
        </span>
      </div>

      {/* Filters */}
      <div className="bg-white dark:bg-[#292943] border border-[#1A1A2E]/10 dark:border-white/10 rounded-[6px] p-3 flex flex-wrap items-center gap-3">
        <div className="relative flex-1 min-w-[220px]">
          <Search className="w-3.5 h-3.5 text-[#5A5B75] absolute left-2.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Rechercher par nom, auteur ou catégorie..."
            className="w-full pl-8 pr-3 py-1.5 text-xs rounded-[6px] bg-[#F7F7FC] dark:bg-[#19192D] border border-[#1A1A2E]/12 dark:border-white/12"
          />
        </div>
        <select
          value={typeFilter}
          onChange={(e) => setTypeFilter(e.target.value)}
          className="px-3 py-1.5 text-xs rounded-[6px] bg-[#F7F7FC] dark:bg-[#19192D] border border-[#1A1A2E]/12 dark:border-white/12"
        >
          <option value="all">Tous les types</option>
          {DOC_TYPES.map((t) => (
            <option key={t} value={t}>
              {t}
            </option>
          ))}
        </select>
        <select
          value={trainingFilter}
          onChange={(e) => setTrainingFilter(e.target.value)}
          className="px-3 py-1.5 text-xs rounded-[6px] bg-[#F7F7FC] dark:bg-[#19192D] border border-[#1A1A2E]/12 dark:border-white/12 max-w-[240px]"
        >
          <option value="all">Toutes les formations</option>
          {db.trainings.map((t) => (
            <option key={t.id} value={t.id}>
              {t.title}
            </option>
          ))}
        </select>
      </div>

      {filtered.length === 0 ? (
        <EmptyState
          icon={FileText}
          title="Aucun document trouvé"
          description="Aucun fichier ne correspond aux critères sélectionnés."
          actionLabel="Ajouter un document"
          onAction={() => setModalOpen(true)}
        />
      ) : (
        <div className="bg-white dark:bg-[#292943] border border-[#1A1A2E]/10 dark:border-white/10 rounded-[6px] overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-[#1A1A2E]/10 dark:border-white/10 bg-[#F7F7FC] dark:bg-[#22223A] text-[11px] font-semibold text-[#5A5B75] dark:text-[#A9ABC4]">
                  <th className="py-2.5 px-4">Nom du document</th>
                  <th className="py-2.5 px-3">Type</th>
                  <th className="py-2.5 px-3">Formation / Session</th>
                  <th className="py-2.5 px-3">Auteur</th>
                  <th className="py-2.5 px-3">Date</th>
                  <th className="py-2.5 px-3 text-right">Taille</th>
                  <th className="py-2.5 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#1A1A2E]/8 dark:divide-white/8">
                {filtered.map((doc) => {
                  const tr = db.trainings.find((t) => t.id === doc.trainingId);
                  const ses = db.sessions.find((s) => s.id === doc.sessionId);
                  return (
                    <tr key={doc.id} className="hover:bg-[#F7F7FC] dark:hover:bg-white/5">
                      <td className="py-2.5 px-4">
                        <div className="font-semibold flex items-center gap-2">
                          <FileText className="w-3.5 h-3.5 text-[#5B5BD6] dark:text-[#8989FF] shrink-0" />
                          <span>{doc.name}</span>
                        </div>
                        {doc.notes && (
                          <div className="text-[11px] text-[#5A5B75] dark:text-[#A9ABC4] mt-0.5">
                            {doc.notes}
                          </div>
                        )}
                      </td>
                      <td className="py-2.5 px-3 whitespace-nowrap">{doc.type}</td>
                      <td className="py-2.5 px-3">
                        <div>{tr?.title ?? doc.category}</div>
                        {ses && (
                          <div className="text-[11px] font-mono-tabular text-[#5A5B75]">
                            {ses.code}
                          </div>
                        )}
                      </td>
                      <td className="py-2.5 px-3 whitespace-nowrap">{doc.author}</td>
                      <td className="py-2.5 px-3 tabular-nums whitespace-nowrap">
                        {formatDateFR(doc.addedAt)}
                      </td>
                      <td className="py-2.5 px-3 text-right font-mono-tabular whitespace-nowrap">
                        {doc.fileSize}
                      </td>
                      <td className="py-2.5 px-4 text-right">
                        <button
                          type="button"
                          onClick={() => setDeleteTarget(doc)}
                          title="Supprimer"
                          className="p-1.5 rounded-[4px] text-[#5A5B75] hover:bg-[#B85E65]/15 hover:text-[#B85E65]"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Add Document Modal */}
      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title="Ajouter un document de démonstration"
        subtitle="Les références et métadonnées sont enregistrées localement dans votre navigateur"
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
              form="doc-form"
              className="px-4 py-2 text-xs font-medium rounded-[6px] bg-[#5B5BD6] dark:bg-[#8989FF] text-white dark:text-[#19192D]"
            >
              Ajouter
            </button>
          </>
        }
      >
        <form id="doc-form" onSubmit={handleSave} className="space-y-3 text-xs">
          <div>
            <label className="block font-medium mb-1">
              Fichier local facultatif (lecture du nom et de la taille uniquement)
            </label>
            <input
              type="file"
              onChange={handleFilePick}
              className="w-full text-xs file:mr-3 file:py-1.5 file:px-3 file:rounded-[4px] file:border-0 file:bg-[#E7E7FA] file:text-[#5B5BD6] file:font-medium"
            />
          </div>

          <div>
            <label className="block font-medium mb-1">Nom du document *</label>
            <input
              type="text"
              required
              value={form.name}
              onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
              placeholder="Ex. Support atelier trésorerie.pdf"
              className="w-full px-3 py-2 rounded-[6px] bg-[#F7F7FC] dark:bg-[#19192D] border border-[#1A1A2E]/15 dark:border-white/15"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block font-medium mb-1">Type</label>
              <select
                value={form.type}
                onChange={(e) =>
                  setForm((f) => ({ ...f, type: e.target.value as DocumentType }))
                }
                className="w-full px-3 py-2 rounded-[6px] bg-[#F7F7FC] dark:bg-[#19192D] border border-[#1A1A2E]/15 dark:border-white/15"
              >
                {DOC_TYPES.map((t) => (
                  <option key={t} value={t}>
                    {t}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block font-medium mb-1">Auteur</label>
              <input
                type="text"
                value={form.author}
                onChange={(e) => setForm((f) => ({ ...f, author: e.target.value }))}
                className="w-full px-3 py-2 rounded-[6px] bg-[#F7F7FC] dark:bg-[#19192D] border border-[#1A1A2E]/15 dark:border-white/15"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block font-medium mb-1">Formation associée</label>
              <select
                value={form.trainingId}
                onChange={(e) =>
                  setForm((f) => ({ ...f, trainingId: e.target.value }))
                }
                className="w-full px-3 py-2 rounded-[6px] bg-[#F7F7FC] dark:bg-[#19192D] border border-[#1A1A2E]/15 dark:border-white/15"
              >
                <option value="">Aucune</option>
                {db.trainings.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.title}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block font-medium mb-1">Session associée</label>
              <select
                value={form.sessionId}
                onChange={(e) =>
                  setForm((f) => ({ ...f, sessionId: e.target.value }))
                }
                className="w-full px-3 py-2 rounded-[6px] bg-[#F7F7FC] dark:bg-[#19192D] border border-[#1A1A2E]/15 dark:border-white/15"
              >
                <option value="">Aucune</option>
                {db.sessions.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.code} — {s.name}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label className="block font-medium mb-1">Notes</label>
            <input
              type="text"
              value={form.notes}
              onChange={(e) => setForm((f) => ({ ...f, notes: e.target.value }))}
              className="w-full px-3 py-2 rounded-[6px] bg-[#F7F7FC] dark:bg-[#19192D] border border-[#1A1A2E]/15 dark:border-white/15"
            />
          </div>
        </form>
      </Modal>

      <ConfirmModal
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={() => {
          if (deleteTarget) deleteDocument(deleteTarget.id);
        }}
        title="Supprimer le document"
        message={`Confirmez-vous la suppression de « ${deleteTarget?.name} » ?`}
        confirmLabel="Supprimer"
        danger
      />
    </div>
  );
};
