import React, { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import {
  Archive,
  ArrowUpDown,
  Download,
  Edit3,
  Eye,
  Plus,
  Search,
  Users,
} from 'lucide-react';
import { useSkillTrack } from '@/src/context/SkillTrackContext';
import { Participant, ParticipantStatus } from '@/src/types';
import { StatusTag } from '@/src/components/ui/StatusTag';
import { Modal } from '@/src/components/ui/Modal';
import { ConfirmModal } from '@/src/components/feedback/ConfirmModal';
import { Pagination } from '@/src/components/ui/Pagination';
import { EmptyState } from '@/src/components/ui/EmptyState';
import { calculateParticipantAttendanceRate } from '@/src/utils/calculations';
import { downloadCSV } from '@/src/utils/export';
import { formatPercent } from '@/src/utils/format';

const PAGE_SIZE = 12;

export const ParticipantsPage: React.FC = () => {
  const { db, addParticipant, updateParticipant, archiveParticipant, notify } =
    useSkillTrack();
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();

  const [search, setSearch] = useState('');
  const [sectorFilter, setSectorFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState('all');
  const [sortField, setSortField] = useState<'fullName' | 'organization' | 'attendance'>(
    'fullName'
  );
  const [sortAsc, setSortAsc] = useState(true);
  const [page, setPage] = useState(1);

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<Participant | null>(null);
  const [archiveTarget, setArchiveTarget] = useState<Participant | null>(null);

  const [form, setForm] = useState({
    fullName: '',
    email: '',
    phone: '',
    organization: '',
    role: '',
    sector: 'Services',
    location: 'Antananarivo',
    status: 'Actif' as ParticipantStatus,
  });

  const sectors = useMemo(
    () => Array.from(new Set(db.participants.map((p) => p.sector))).sort(),
    [db.participants]
  );

  const openCreateModal = () => {
    setEditing(null);
    setForm({
      fullName: '',
      email: '',
      phone: '+261 34 ',
      organization: '',
      role: '',
      sector: 'Services',
      location: db.preferences.defaultCity,
      status: 'Actif',
    });
    setModalOpen(true);
  };

  useEffect(() => {
    if (searchParams.get('action') === 'new') {
      openCreateModal();
      setSearchParams({}, { replace: true });
    }
  }, [searchParams]);

  const openEditModal = (p: Participant) => {
    setEditing(p);
    setForm({
      fullName: p.fullName,
      email: p.email,
      phone: p.phone,
      organization: p.organization,
      role: p.role,
      sector: p.sector,
      location: p.location,
      status: p.status,
    });
    setModalOpen(true);
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.fullName.trim() || !form.email.trim()) return;
    if (editing) {
      updateParticipant(editing.id, form);
    } else {
      addParticipant(form);
    }
    setModalOpen(false);
  };

  const enriched = useMemo(() => {
    return db.participants.map((p) => {
      const activeEnr = db.enrollments.filter(
        (e) =>
          e.participantId === p.id &&
          e.status !== 'Annulée' &&
          e.status !== "Sur liste d'attente"
      );
      const trainingsCount = new Set(activeEnr.map((e) => e.trainingId)).size;
      const sessionsCount = activeEnr.length;
      const attendanceRate = calculateParticipantAttendanceRate(db, p.id);
      return {
        participant: p,
        trainingsCount,
        sessionsCount,
        attendanceRate,
      };
    });
  }, [db]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return enriched
      .filter(({ participant: p }) => {
        if (sectorFilter !== 'all' && p.sector !== sectorFilter) return false;
        if (statusFilter !== 'all' && p.status !== statusFilter) return false;
        if (!q) return true;
        return (
          p.fullName.toLowerCase().includes(q) ||
          p.organization.toLowerCase().includes(q) ||
          p.email.toLowerCase().includes(q) ||
          p.code.toLowerCase().includes(q) ||
          p.location.toLowerCase().includes(q)
        );
      })
      .sort((a, b) => {
        let cmp = 0;
        if (sortField === 'fullName') {
          cmp = a.participant.fullName.localeCompare(b.participant.fullName);
        } else if (sortField === 'organization') {
          cmp = a.participant.organization.localeCompare(b.participant.organization);
        } else {
          cmp = (a.attendanceRate ?? -1) - (b.attendanceRate ?? -1);
        }
        return sortAsc ? cmp : -cmp;
      });
  }, [enriched, search, sectorFilter, sortAsc, sortField, statusFilter]);

  const paginated = useMemo(() => {
    const start = (page - 1) * PAGE_SIZE;
    return filtered.slice(start, start + PAGE_SIZE);
  }, [filtered, page]);

  useEffect(() => {
    setPage(1);
  }, [search, sectorFilter, statusFilter]);

  const handleExportCSV = () => {
    downloadCSV(
      'skilltrack-participants.csv',
      [
        'Code',
        'Nom complet',
        'Organisation',
        'Fonction',
        'Secteur',
        'Localisation',
        'Email',
        'Téléphone',
        'Formations suivies',
        'Sessions suivies',
        'Taux présence (%)',
        'Statut',
      ],
      filtered.map((item) => [
        item.participant.code,
        item.participant.fullName,
        item.participant.organization,
        item.participant.role,
        item.participant.sector,
        item.participant.location,
        item.participant.email,
        item.participant.phone,
        item.trainingsCount,
        item.sessionsCount,
        item.attendanceRate ?? '',
        item.participant.status,
      ])
    );
    notify('Export CSV généré', 'success', `${filtered.length} participant(s) exporté(s)`);
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-[#1A1A2E] dark:text-[#F0F0FA]">
            Participants
          </h1>
          <p className="text-xs text-[#5A5B75] dark:text-[#A9ABC4] mt-0.5">
            Annuaire centralisé des apprenants, organisations représentées et assiduité
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={handleExportCSV}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium rounded-[6px] border border-[#1A1A2E]/15 dark:border-white/15 bg-white dark:bg-[#292943] hover:bg-[#F7F7FC] dark:hover:bg-white/10"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Export CSV</span>
          </button>
          <button
            type="button"
            onClick={openCreateModal}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium rounded-[6px] bg-[#5B5BD6] dark:bg-[#8989FF] text-white dark:text-[#19192D]"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Nouveau participant</span>
          </button>
        </div>
      </div>

      {/* Filters */}
      <div className="bg-white dark:bg-[#292943] border border-[#1A1A2E]/10 dark:border-white/10 rounded-[6px] p-3 flex flex-wrap items-center gap-3">
        <div className="relative flex-1 min-w-[220px]">
          <Search className="w-3.5 h-3.5 text-[#5A5B75] dark:text-[#A9ABC4] absolute left-2.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Rechercher par nom, organisation, ville ou code..."
            className="w-full pl-8 pr-3 py-1.5 text-xs rounded-[6px] bg-[#F7F7FC] dark:bg-[#19192D] border border-[#1A1A2E]/12 dark:border-white/12 focus:outline-none focus:border-[#5B5BD6]"
          />
        </div>
        <select
          value={sectorFilter}
          onChange={(e) => setSectorFilter(e.target.value)}
          className="px-3 py-1.5 text-xs rounded-[6px] bg-[#F7F7FC] dark:bg-[#19192D] border border-[#1A1A2E]/12 dark:border-white/12"
        >
          <option value="all">Tous les secteurs</option>
          {sectors.map((s) => (
            <option key={s} value={s}>
              {s}
            </option>
          ))}
        </select>
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="px-3 py-1.5 text-xs rounded-[6px] bg-[#F7F7FC] dark:bg-[#19192D] border border-[#1A1A2E]/12 dark:border-white/12"
        >
          <option value="all">Tous les statuts</option>
          <option value="Actif">Actif</option>
          <option value="En formation">En formation</option>
          <option value="Archivé">Archivé</option>
        </select>
      </div>

      {/* Table */}
      {filtered.length === 0 ? (
        <EmptyState
          icon={Users}
          title="Aucun participant trouvé"
          description="Aucun dossier participant ne correspond à votre recherche."
          actionLabel="Ajouter un participant"
          onAction={openCreateModal}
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
                      onClick={() => {
                        setSortField('fullName');
                        setSortAsc((v) => !v);
                      }}
                      className="inline-flex items-center gap-1 hover:text-[#1A1A2E] dark:hover:text-white"
                    >
                      <span>Nom</span>
                      <ArrowUpDown className="w-3 h-3" />
                    </button>
                  </th>
                  <th className="py-2.5 px-3">
                    <button
                      type="button"
                      onClick={() => {
                        setSortField('organization');
                        setSortAsc((v) => !v);
                      }}
                      className="inline-flex items-center gap-1 hover:text-[#1A1A2E] dark:hover:text-white"
                    >
                      <span>Organisation</span>
                      <ArrowUpDown className="w-3 h-3" />
                    </button>
                  </th>
                  <th className="py-2.5 px-3">Contact</th>
                  <th className="py-2.5 px-3 text-right">Formations</th>
                  <th className="py-2.5 px-3 text-right">Sessions</th>
                  <th className="py-2.5 px-3 text-right">
                    <button
                      type="button"
                      onClick={() => {
                        setSortField('attendance');
                        setSortAsc((v) => !v);
                      }}
                      className="inline-flex items-center gap-1 hover:text-[#1A1A2E] dark:hover:text-white"
                    >
                      <span>Présence</span>
                      <ArrowUpDown className="w-3 h-3" />
                    </button>
                  </th>
                  <th className="py-2.5 px-3">Statut</th>
                  <th className="py-2.5 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#1A1A2E]/8 dark:divide-white/8 text-xs">
                {paginated.map(({ participant: p, trainingsCount, sessionsCount, attendanceRate }) => (
                  <tr key={p.id} className="hover:bg-[#F7F7FC] dark:hover:bg-white/5">
                    <td className="py-2.5 px-4">
                      <Link
                        to={`/participants/${p.id}`}
                        className="font-semibold text-[#1A1A2E] dark:text-[#F0F0FA] hover:text-[#5B5BD6] dark:hover:text-[#8989FF]"
                      >
                        {p.fullName}
                      </Link>
                      <div className="text-[11px] text-[#5A5B75] dark:text-[#A9ABC4]">
                        <span className="font-mono-tabular">{p.code}</span> · {p.location}
                      </div>
                    </td>
                    <td className="py-2.5 px-3">
                      <div className="text-[#1A1A2E] dark:text-[#F0F0FA]">{p.organization}</div>
                      <div className="text-[11px] text-[#5A5B75] dark:text-[#A9ABC4]">
                        {p.role} · {p.sector}
                      </div>
                    </td>
                    <td className="py-2.5 px-3">
                      <div className="text-[#1A1A2E] dark:text-[#F0F0FA]">{p.email}</div>
                      <div className="text-[11px] font-mono-tabular text-[#5A5B75] dark:text-[#A9ABC4]">
                        {p.phone}
                      </div>
                    </td>
                    <td className="py-2.5 px-3 text-right font-mono-tabular font-semibold">
                      {trainingsCount}
                    </td>
                    <td className="py-2.5 px-3 text-right font-mono-tabular font-semibold">
                      {sessionsCount}
                    </td>
                    <td className="py-2.5 px-3 text-right font-mono-tabular font-semibold">
                      {formatPercent(attendanceRate)}
                    </td>
                    <td className="py-2.5 px-3">
                      <StatusTag status={p.status} compact />
                    </td>
                    <td className="py-2.5 px-4 text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => navigate(`/participants/${p.id}`)}
                          title="Consulter la fiche"
                          className="p-1.5 rounded-[4px] text-[#5A5B75] hover:bg-[#E7E7FA] dark:hover:bg-white/10 hover:text-[#5B5BD6]"
                        >
                          <Eye className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => openEditModal(p)}
                          title="Modifier"
                          className="p-1.5 rounded-[4px] text-[#5A5B75] hover:bg-[#E7E7FA] dark:hover:bg-white/10 hover:text-[#5B5BD6]"
                        >
                          <Edit3 className="w-3.5 h-3.5" />
                        </button>
                        {p.status !== 'Archivé' && (
                          <button
                            type="button"
                            onClick={() => setArchiveTarget(p)}
                            title="Archiver"
                            className="p-1.5 rounded-[4px] text-[#5A5B75] hover:bg-[#B85E65]/15 hover:text-[#B85E65]"
                          >
                            <Archive className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <Pagination
            currentPage={page}
            totalItems={filtered.length}
            pageSize={PAGE_SIZE}
            onPageChange={setPage}
          />
        </div>
      )}

      {/* Create / Edit Modal */}
      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? 'Modifier le participant' : 'Nouveau participant'}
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
              form="participant-form"
              className="px-4 py-2 text-xs font-medium rounded-[6px] bg-[#5B5BD6] dark:bg-[#8989FF] text-white dark:text-[#19192D]"
            >
              {editing ? 'Enregistrer' : 'Créer le participant'}
            </button>
          </>
        }
      >
        <form id="participant-form" onSubmit={handleSave} className="space-y-3 text-xs">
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
              <label className="block font-medium mb-1">Localisation</label>
              <input
                type="text"
                value={form.location}
                onChange={(e) => setForm((f) => ({ ...f, location: e.target.value }))}
                className="w-full px-3 py-2 rounded-[6px] bg-[#F7F7FC] dark:bg-[#19192D] border border-[#1A1A2E]/15 dark:border-white/15"
              />
            </div>
            <div>
              <label className="block font-medium mb-1">Organisation / Entreprise</label>
              <input
                type="text"
                value={form.organization}
                onChange={(e) => setForm((f) => ({ ...f, organization: e.target.value }))}
                className="w-full px-3 py-2 rounded-[6px] bg-[#F7F7FC] dark:bg-[#19192D] border border-[#1A1A2E]/15 dark:border-white/15"
              />
            </div>
            <div>
              <label className="block font-medium mb-1">Fonction</label>
              <input
                type="text"
                value={form.role}
                onChange={(e) => setForm((f) => ({ ...f, role: e.target.value }))}
                className="w-full px-3 py-2 rounded-[6px] bg-[#F7F7FC] dark:bg-[#19192D] border border-[#1A1A2E]/15 dark:border-white/15"
              />
            </div>
            <div>
              <label className="block font-medium mb-1">Secteur d’activité</label>
              <input
                type="text"
                value={form.sector}
                onChange={(e) => setForm((f) => ({ ...f, sector: e.target.value }))}
                className="w-full px-3 py-2 rounded-[6px] bg-[#F7F7FC] dark:bg-[#19192D] border border-[#1A1A2E]/15 dark:border-white/15"
              />
            </div>
            <div>
              <label className="block font-medium mb-1">Statut</label>
              <select
                value={form.status}
                onChange={(e) =>
                  setForm((f) => ({ ...f, status: e.target.value as ParticipantStatus }))
                }
                className="w-full px-3 py-2 rounded-[6px] bg-[#F7F7FC] dark:bg-[#19192D] border border-[#1A1A2E]/15 dark:border-white/15"
              >
                <option value="Actif">Actif</option>
                <option value="En formation">En formation</option>
                <option value="Archivé">Archivé</option>
              </select>
            </div>
          </div>
        </form>
      </Modal>

      <ConfirmModal
        open={Boolean(archiveTarget)}
        onClose={() => setArchiveTarget(null)}
        onConfirm={() => {
          if (archiveTarget) archiveParticipant(archiveTarget.id);
        }}
        title="Archiver le participant"
        message={`Confirmez-vous l’archivage du dossier de ${archiveTarget?.fullName} ?`}
        confirmLabel="Archiver"
        danger
      />
    </div>
  );
};
