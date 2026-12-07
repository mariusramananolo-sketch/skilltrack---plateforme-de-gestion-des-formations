import React, { useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { CheckCheck, CheckSquare, Info, Save } from 'lucide-react';
import { useSkillTrack } from '@/src/context/SkillTrackContext';
import { AttendanceStatus } from '@/src/types';
import { StatusTag } from '@/src/components/ui/StatusTag';
import { getSessionActiveAttendeeEnrollments } from '@/src/utils/calculations';
import { formatDateRangeFR } from '@/src/utils/format';

interface DraftEntry {
  enrollmentId: string;
  participantId: string;
  status: AttendanceStatus;
  arrivalTime: string;
  comment: string;
}

const ATTENDANCE_STATUSES: AttendanceStatus[] = [
  'Présent',
  'Retard',
  'Excusé',
  'Absent',
];

export const AttendancePage: React.FC = () => {
  const { db, batchSaveAttendance } = useSkillTrack();
  const [searchParams] = useSearchParams();

  const eligibleSessions = useMemo(
    () =>
      db.sessions
        .slice()
        .sort((a, b) => b.startDate.localeCompare(a.startDate)),
    [db.sessions]
  );

  const defaultSessionId = useMemo(() => {
    const fromQuery = searchParams.get('session');
    if (fromQuery && db.sessions.some((s) => s.id === fromQuery)) return fromQuery;
    const ongoing = db.sessions.find((s) => s.status === 'En cours');
    if (ongoing) return ongoing.id;
    const nonCancelled = db.sessions.find((s) => s.status !== 'Annulée');
    return nonCancelled?.id ?? db.sessions[0]?.id ?? '';
  }, [db.sessions, searchParams]);

  const [selectedSessionId, setSelectedSessionId] = useState(defaultSessionId);
  const [statusFilter, setStatusFilter] = useState<'all' | AttendanceStatus>('all');
  const [drafts, setDrafts] = useState<Record<string, DraftEntry>>({});

  useEffect(() => {
    if (searchParams.get('session')) {
      setSelectedSessionId(searchParams.get('session')!);
    }
  }, [searchParams]);

  const selectedSession = db.sessions.find((s) => s.id === selectedSessionId);
  const selectedTraining = db.trainings.find(
    (t) => t.id === selectedSession?.trainingId
  );

  const sessionEnrollments = useMemo(() => {
    if (!selectedSessionId) return [];
    return getSessionActiveAttendeeEnrollments(db.enrollments, selectedSessionId);
  }, [db.enrollments, selectedSessionId]);

  // Sync draft state whenever session or saved attendance changes
  useEffect(() => {
    const next: Record<string, DraftEntry> = {};
    for (const enr of sessionEnrollments) {
      const saved = db.attendance.find(
        (a) => a.sessionId === selectedSessionId && a.participantId === enr.participantId
      );
      next[enr.participantId] = {
        enrollmentId: enr.id,
        participantId: enr.participantId,
        status: saved?.status ?? 'Présent',
        arrivalTime: saved?.arrivalTime ?? '',
        comment: saved?.comment ?? '',
      };
    }
    setDrafts(next);
  }, [db.attendance, selectedSessionId, sessionEnrollments]);

  const participantsMap = useMemo(
    () => new Map(db.participants.map((p) => [p.id, p])),
    [db.participants]
  );

  const draftList = useMemo(() => Object.values(drafts), [drafts]);

  const summary = useMemo(() => {
    const total = draftList.length;
    const present = draftList.filter((d) => d.status === 'Présent').length;
    const late = draftList.filter((d) => d.status === 'Retard').length;
    const excused = draftList.filter((d) => d.status === 'Excusé').length;
    const absent = draftList.filter((d) => d.status === 'Absent').length;
    const rate =
      selectedSession?.status === 'Annulée' || total === 0
        ? null
        : Math.round(((present + late) / total) * 100);
    return { total, present, late, excused, absent, rate };
  }, [draftList, selectedSession?.status]);

  const filteredEntries = useMemo(() => {
    return draftList.filter((entry) => {
      if (statusFilter !== 'all' && entry.status !== statusFilter) return false;
      return true;
    });
  }, [draftList, statusFilter]);

  const updateDraft = (participantId: string, patch: Partial<DraftEntry>) => {
    setDrafts((prev) => ({
      ...prev,
      [participantId]: { ...prev[participantId], ...patch },
    }));
  };

  const handleMarkAllPresent = () => {
    setDrafts((prev) => {
      const next: Record<string, DraftEntry> = {};
      for (const [k, v] of Object.entries(prev)) {
        next[k] = { ...v, status: 'Présent', arrivalTime: v.arrivalTime || '08:30' };
      }
      return next;
    });
  };

  const handleSave = () => {
    if (!selectedSessionId || selectedSession?.status === 'Annulée') return;
    batchSaveAttendance(
      selectedSessionId,
      draftList.map((d) => ({
        enrollmentId: d.enrollmentId,
        participantId: d.participantId,
        status: d.status,
        arrivalTime: d.arrivalTime.trim() || undefined,
        comment: d.comment.trim() || undefined,
      }))
    );
  };

  const savedCountForSession = db.attendance.filter(
    (a) => a.sessionId === selectedSessionId
  ).length;

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-[#1A1A2E] dark:text-[#F0F0FA]">
            Gestion des présences
          </h1>
          <p className="text-xs text-[#5A5B75] dark:text-[#A9ABC4] mt-0.5">
            Feuille d’émargement rapide optimisée pour le suivi en salle sur ordinateur et tablette
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            disabled={!selectedSession || selectedSession.status === 'Annulée' || draftList.length === 0}
            onClick={handleMarkAllPresent}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium rounded-[6px] border border-[#1A1A2E]/15 dark:border-white/15 bg-white dark:bg-[#292943] hover:bg-[#F7F7FC] dark:hover:bg-white/10 disabled:opacity-45"
          >
            <CheckCheck className="w-3.5 h-3.5" />
            <span>Tous présents</span>
          </button>
          <button
            type="button"
            disabled={!selectedSession || selectedSession.status === 'Annulée' || draftList.length === 0}
            onClick={handleSave}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold rounded-[6px] bg-[#5B5BD6] dark:bg-[#8989FF] text-white dark:text-[#19192D] disabled:opacity-45"
          >
            <Save className="w-3.5 h-3.5" />
            <span>Enregistrer les présences</span>
          </button>
        </div>
      </div>

      {/* Session Selector & Status Filter */}
      <div className="bg-white dark:bg-[#292943] border border-[#1A1A2E]/10 dark:border-white/10 rounded-[6px] p-4 space-y-3">
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-3 items-end">
          <div className="lg:col-span-2">
            <label className="block text-xs font-medium mb-1">
              Session de formation
            </label>
            <select
              value={selectedSessionId}
              onChange={(e) => setSelectedSessionId(e.target.value)}
              className="w-full px-3 py-2 text-xs rounded-[6px] bg-[#F7F7FC] dark:bg-[#19192D] border border-[#1A1A2E]/15 dark:border-white/15"
            >
              {eligibleSessions.map((ses) => (
                <option key={ses.id} value={ses.id}>
                  {ses.code} — {ses.name} ({ses.status})
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-xs font-medium mb-1">Filtrer par statut</label>
            <select
              value={statusFilter}
              onChange={(e) =>
                setStatusFilter(e.target.value as 'all' | AttendanceStatus)
              }
              className="w-full px-3 py-2 text-xs rounded-[6px] bg-[#F7F7FC] dark:bg-[#19192D] border border-[#1A1A2E]/15 dark:border-white/15"
            >
              <option value="all">Tous les participants ({draftList.length})</option>
              {ATTENDANCE_STATUSES.map((st) => (
                <option key={st} value={st}>
                  {st}
                </option>
              ))}
            </select>
          </div>
        </div>

        {selectedSession && (
          <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-[#1A1A2E]/8 dark:border-white/8 text-xs">
            <div className="flex flex-wrap items-center gap-2 text-[#5A5B75] dark:text-[#A9ABC4]">
              <StatusTag status={selectedSession.status} compact />
              <span>{selectedTraining?.title}</span>
              <span>·</span>
              <span className="tabular-nums">
                {formatDateRangeFR(selectedSession.startDate, selectedSession.endDate)}
              </span>
              <span>·</span>
              <span>{selectedSession.location}</span>
            </div>
            <div className="text-[11px] font-medium text-[#5A5B75] dark:text-[#A9ABC4]">
              {savedCountForSession} relevé(s) enregistré(s) en base
            </div>
          </div>
        )}
      </div>

      {selectedSession?.status === 'Annulée' ? (
        <div className="p-4 rounded-[6px] bg-[#B85E65]/12 border border-[#B85E65]/30 text-xs flex items-center gap-2.5 text-[#B85E65]">
          <Info className="w-4 h-4 shrink-0" />
          <span>
            Cette session est annulée. Conformément aux règles de gestion, aucune absence
            n’est comptabilisée sur une session annulée.
          </span>
        </div>
      ) : (
        <>
          {/* Summary KPI Strip */}
          <div className="grid grid-cols-2 sm:grid-cols-5 gap-3 text-xs">
            <div className="bg-white dark:bg-[#292943] border border-[#1A1A2E]/10 dark:border-white/10 rounded-[6px] p-3">
              <div className="text-[#5A5B75] dark:text-[#A9ABC4]">Taux de présence</div>
              <div className="text-xl font-bold mt-1 tabular-nums text-[#5B5BD6] dark:text-[#8989FF]">
                {summary.rate !== null ? `${summary.rate} %` : '—'}
              </div>
            </div>
            <div className="bg-white dark:bg-[#292943] border border-[#1A1A2E]/10 dark:border-white/10 rounded-[6px] p-3">
              <div className="text-[#5A5B75] dark:text-[#A9ABC4]">Présents</div>
              <div className="text-xl font-bold mt-1 tabular-nums text-[#43866C]">
                {summary.present}
              </div>
            </div>
            <div className="bg-white dark:bg-[#292943] border border-[#1A1A2E]/10 dark:border-white/10 rounded-[6px] p-3">
              <div className="text-[#5A5B75] dark:text-[#A9ABC4]">Retards</div>
              <div className="text-xl font-bold mt-1 tabular-nums text-[#C28B4D]">
                {summary.late}
              </div>
            </div>
            <div className="bg-white dark:bg-[#292943] border border-[#1A1A2E]/10 dark:border-white/10 rounded-[6px] p-3">
              <div className="text-[#5A5B75] dark:text-[#A9ABC4]">Excusés</div>
              <div className="text-xl font-bold mt-1 tabular-nums text-[#5C83AD]">
                {summary.excused}
              </div>
            </div>
            <div className="bg-white dark:bg-[#292943] border border-[#1A1A2E]/10 dark:border-white/10 rounded-[6px] p-3">
              <div className="text-[#5A5B75] dark:text-[#A9ABC4]">Absents</div>
              <div className="text-xl font-bold mt-1 tabular-nums text-[#B85E65]">
                {summary.absent}
              </div>
            </div>
          </div>

          {/* Attendance Sheet Table */}
          <div className="bg-white dark:bg-[#292943] border border-[#1A1A2E]/10 dark:border-white/10 rounded-[6px] overflow-hidden">
            {filteredEntries.length === 0 ? (
              <div className="p-8 text-center text-xs text-[#5A5B75] dark:text-[#A9ABC4]">
                <CheckSquare className="w-6 h-6 mx-auto mb-2 text-[#5B5BD6]" />
                Aucun participant inscrit (confirmé) à afficher pour cette session.
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="border-b border-[#1A1A2E]/10 dark:border-white/10 bg-[#F7F7FC] dark:bg-[#22223A] text-[11px] font-semibold text-[#5A5B75] dark:text-[#A9ABC4]">
                      <th className="py-2.5 px-4">Participant</th>
                      <th className="py-2.5 px-3">Organisation</th>
                      <th className="py-2.5 px-3">Statut de présence</th>
                      <th className="py-2.5 px-3">Heure d’arrivée</th>
                      <th className="py-2.5 px-4">Commentaire</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#1A1A2E]/8 dark:divide-white/8">
                    {filteredEntries.map((entry) => {
                      const p = participantsMap.get(entry.participantId);
                      return (
                        <tr
                          key={entry.participantId}
                          className="hover:bg-[#F7F7FC]/60 dark:hover:bg-white/4"
                        >
                          <td className="py-3 px-4 whitespace-nowrap">
                            <Link
                              to={`/participants/${entry.participantId}`}
                              className="font-semibold text-[#1A1A2E] dark:text-[#F0F0FA] hover:text-[#5B5BD6]"
                            >
                              {p?.fullName ?? entry.participantId}
                            </Link>
                            <div className="text-[11px] font-mono-tabular text-[#5A5B75] dark:text-[#A9ABC4]">
                              {p?.code}
                            </div>
                          </td>
                          <td className="py-3 px-3 text-[#5A5B75] dark:text-[#A9ABC4] whitespace-nowrap">
                            {p?.organization ?? '—'}
                          </td>
                          <td className="py-3 px-3">
                            <div className="inline-flex flex-wrap gap-1.5">
                              {ATTENDANCE_STATUSES.map((st) => {
                                const active = entry.status === st;
                                const activeClass =
                                  st === 'Présent'
                                    ? 'bg-[#43866C] text-white border-[#43866C]'
                                    : st === 'Retard'
                                    ? 'bg-[#C28B4D] text-white border-[#C28B4D]'
                                    : st === 'Excusé'
                                    ? 'bg-[#5C83AD] text-white border-[#5C83AD]'
                                    : 'bg-[#B85E65] text-white border-[#B85E65]';
                                return (
                                  <button
                                    key={st}
                                    type="button"
                                    onClick={() =>
                                      updateDraft(entry.participantId, { status: st })
                                    }
                                    className={`px-3 py-1.5 min-h-[34px] rounded-[4px] border text-xs font-medium transition-colors whitespace-nowrap ${
                                      active
                                        ? activeClass
                                        : 'bg-[#F7F7FC] dark:bg-[#19192D] border-[#1A1A2E]/12 dark:border-white/12 text-[#5A5B75] dark:text-[#A9ABC4] hover:border-[#5B5BD6]'
                                    }`}
                                  >
                                    {st}
                                  </button>
                                );
                              })}
                            </div>
                          </td>
                          <td className="py-3 px-3">
                            <input
                              type="time"
                              value={entry.arrivalTime}
                              disabled={
                                entry.status === 'Absent' || entry.status === 'Excusé'
                              }
                              onChange={(e) =>
                                updateDraft(entry.participantId, {
                                  arrivalTime: e.target.value,
                                })
                              }
                              className="px-2.5 py-1.5 rounded-[4px] bg-[#F7F7FC] dark:bg-[#19192D] border border-[#1A1A2E]/15 dark:border-white/15 font-mono-tabular text-xs disabled:opacity-40"
                            />
                          </td>
                          <td className="py-3 px-4 min-w-[200px]">
                            <input
                              type="text"
                              value={entry.comment}
                              onChange={(e) =>
                                updateDraft(entry.participantId, {
                                  comment: e.target.value,
                                })
                              }
                              placeholder="Note facultative..."
                              className="w-full px-2.5 py-1.5 rounded-[4px] bg-[#F7F7FC] dark:bg-[#19192D] border border-[#1A1A2E]/15 dark:border-white/15 text-xs"
                            />
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </>
      )}
    </div>
  );
};
