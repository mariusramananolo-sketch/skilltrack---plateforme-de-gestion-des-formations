import React, { useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ChevronLeft, ChevronRight, Calendar as CalendarIcon, MapPin, UserCheck } from 'lucide-react';
import { useSkillTrack } from '@/src/context/SkillTrackContext';
import { Session } from '@/src/types';
import { StatusTag } from '@/src/components/ui/StatusTag';
import { Modal } from '@/src/components/ui/Modal';
import { getSessionReservedEnrollments } from '@/src/utils/calculations';
import { formatDateRangeFR } from '@/src/utils/format';

type ViewMode = 'month' | 'week' | 'list';

const WEEKDAYS = ['Lun', 'Mar', 'Mer', 'Jeu', 'Ven', 'Sam', 'Dim'];

function toISO(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export const CalendarPage: React.FC = () => {
  const { db } = useSkillTrack();
  const navigate = useNavigate();

  const [view, setView] = useState<ViewMode>('month');
  // Start around Dec 2026 where ongoing and upcoming sessions live
  const [cursorDate, setCursorDate] = useState<Date>(new Date(2026, 11, 4));
  const [selectedSession, setSelectedSession] = useState<Session | null>(null);

  const trainersMap = useMemo(
    () => new Map(db.trainers.map((t) => [t.id, t])),
    [db.trainers]
  );
  const trainingsMap = useMemo(
    () => new Map(db.trainings.map((t) => [t.id, t])),
    [db.trainings]
  );

  // Month grid cells (Monday-first)
  const monthCells = useMemo(() => {
    const year = cursorDate.getFullYear();
    const month = cursorDate.getMonth();
    const firstOfMonth = new Date(year, month, 1);
    const jsDay = firstOfMonth.getDay(); // 0=Sun..6=Sat
    const mondayOffset = (jsDay + 6) % 7;
    const gridStart = new Date(year, month, 1 - mondayOffset);

    return Array.from({ length: 42 }, (_, idx) => {
      const d = new Date(
        gridStart.getFullYear(),
        gridStart.getMonth(),
        gridStart.getDate() + idx
      );
      return {
        date: d,
        iso: toISO(d),
        inCurrentMonth: d.getMonth() === month,
      };
    });
  }, [cursorDate]);

  // Week grid cells (Monday to Sunday around cursorDate)
  const weekCells = useMemo(() => {
    const jsDay = cursorDate.getDay();
    const mondayOffset = (jsDay + 6) % 7;
    const monday = new Date(
      cursorDate.getFullYear(),
      cursorDate.getMonth(),
      cursorDate.getDate() - mondayOffset
    );
    return Array.from({ length: 7 }, (_, idx) => {
      const d = new Date(monday.getFullYear(), monday.getMonth(), monday.getDate() + idx);
      return {
        date: d,
        iso: toISO(d),
      };
    });
  }, [cursorDate]);

  const getSessionsOnDay = (iso: string) =>
    db.sessions.filter((s) => s.startDate <= iso && s.endDate >= iso);

  const handlePrev = () => {
    if (view === 'month') {
      setCursorDate(new Date(cursorDate.getFullYear(), cursorDate.getMonth() - 1, 1));
    } else if (view === 'week') {
      setCursorDate(
        new Date(cursorDate.getFullYear(), cursorDate.getMonth(), cursorDate.getDate() - 7)
      );
    } else {
      setCursorDate(new Date(cursorDate.getFullYear(), cursorDate.getMonth() - 1, 1));
    }
  };

  const handleNext = () => {
    if (view === 'month') {
      setCursorDate(new Date(cursorDate.getFullYear(), cursorDate.getMonth() + 1, 1));
    } else if (view === 'week') {
      setCursorDate(
        new Date(cursorDate.getFullYear(), cursorDate.getMonth(), cursorDate.getDate() + 7)
      );
    } else {
      setCursorDate(new Date(cursorDate.getFullYear(), cursorDate.getMonth() + 1, 1));
    }
  };

  const headerLabel = useMemo(() => {
    if (view === 'week') {
      const start = weekCells[0].iso;
      const end = weekCells[6].iso;
      return `Semaine · ${formatDateRangeFR(start, end)}`;
    }
    return cursorDate.toLocaleDateString('fr-FR', {
      month: 'long',
      year: 'numeric',
    });
  }, [cursorDate, view, weekCells]);

  const sortedSessionsForList = useMemo(
    () =>
      db.sessions
        .slice()
        .sort((a, b) => a.startDate.localeCompare(b.startDate)),
    [db.sessions]
  );

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-[#1A1A2E] dark:text-[#F0F0FA]">
            Calendrier des formations
          </h1>
          <p className="text-xs text-[#5A5B75] dark:text-[#A9ABC4] mt-0.5">
            Visualisation synchronisée avec les sessions planifiées, en cours et terminées
          </p>
        </div>

        <div className="flex items-center gap-2">
          <div className="inline-flex rounded-[6px] border border-[#1A1A2E]/12 dark:border-white/12 bg-white dark:bg-[#292943] p-0.5">
            {(
              [
                { key: 'month', label: 'Mois' },
                { key: 'week', label: 'Semaine' },
                { key: 'list', label: 'Liste' },
              ] as const
            ).map((opt) => (
              <button
                key={opt.key}
                type="button"
                onClick={() => setView(opt.key)}
                className={`px-3 py-1.5 text-xs font-medium rounded-[4px] transition-colors ${
                  view === opt.key
                    ? 'bg-[#5B5BD6] dark:bg-[#8989FF] text-white dark:text-[#19192D]'
                    : 'text-[#5A5B75] dark:text-[#A9ABC4] hover:text-[#1A1A2E] dark:hover:text-white'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Calendar Navigation Bar */}
      {view !== 'list' && (
        <div className="bg-white dark:bg-[#292943] border border-[#1A1A2E]/10 dark:border-white/10 rounded-[6px] px-4 py-2.5 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handlePrev}
              aria-label="Période précédente"
              className="p-1.5 rounded-[4px] border border-[#1A1A2E]/12 dark:border-white/12 hover:bg-[#F0F0FA] dark:hover:bg-white/10"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => setCursorDate(new Date(2026, 11, 4))}
              className="px-2.5 py-1 text-xs font-medium rounded-[4px] border border-[#1A1A2E]/12 dark:border-white/12 hover:bg-[#F0F0FA] dark:hover:bg-white/10"
            >
              Aujourd’hui
            </button>
            <button
              type="button"
              onClick={handleNext}
              aria-label="Période suivante"
              className="p-1.5 rounded-[4px] border border-[#1A1A2E]/12 dark:border-white/12 hover:bg-[#F0F0FA] dark:hover:bg-white/10"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
          <h2 className="text-sm font-semibold capitalize text-[#1A1A2E] dark:text-[#F0F0FA]">
            {headerLabel}
          </h2>
          <Link
            to="/sessions?action=new"
            className="text-xs font-medium text-[#5B5BD6] dark:text-[#8989FF] hover:underline"
          >
            + Planifier session
          </Link>
        </div>
      )}

      {/* Month View */}
      {view === 'month' && (
        <div className="bg-white dark:bg-[#292943] border border-[#1A1A2E]/10 dark:border-white/10 rounded-[6px] overflow-hidden">
          <div className="grid grid-cols-7 border-b border-[#1A1A2E]/10 dark:border-white/10 bg-[#F7F7FC] dark:bg-[#22223A]">
            {WEEKDAYS.map((day) => (
              <div
                key={day}
                className="py-2 px-2 text-center text-[11px] font-semibold text-[#5A5B75] dark:text-[#A9ABC4]"
              >
                {day}
              </div>
            ))}
          </div>
          <div className="grid grid-cols-7">
            {monthCells.map((cell) => {
              const daySessions = getSessionsOnDay(cell.iso);
              const isToday = cell.iso === '2026-12-04';
              return (
                <div
                  key={cell.iso}
                  className={`min-h-[96px] p-1.5 border-r border-b border-[#1A1A2E]/8 dark:border-white/8 last:border-r-0 ${
                    cell.inCurrentMonth
                      ? ''
                      : 'bg-[#F7F7FC]/60 dark:bg-[#19192D]/35 opacity-60'
                  }`}
                >
                  <div className="flex items-center justify-between mb-1">
                    <span
                      className={`text-[11px] font-mono-tabular px-1.5 py-0.5 rounded-[4px] ${
                        isToday
                          ? 'bg-[#5B5BD6] dark:bg-[#8989FF] text-white dark:text-[#19192D] font-bold'
                          : 'text-[#5A5B75] dark:text-[#A9ABC4]'
                      }`}
                    >
                      {cell.date.getDate()}
                    </span>
                  </div>
                  <div className="space-y-1">
                    {daySessions.slice(0, 3).map((ses) => {
                      const statusBg =
                        ses.status === 'Annulée'
                          ? 'bg-[#B85E65]/15 text-[#A0454C] dark:text-[#DF8990]'
                          : ses.status === 'Terminée'
                          ? 'bg-[#43866C]/15 text-[#43866C] dark:text-[#66B898]'
                          : ses.status === 'En cours'
                          ? 'bg-[#5B5BD6] text-white dark:bg-[#8989FF] dark:text-[#19192D]'
                          : 'bg-[#E7E7FA] dark:bg-[#8989FF]/18 text-[#5B5BD6] dark:text-[#9D9DFF]';
                      return (
                        <button
                          key={ses.id}
                          type="button"
                          onClick={() => setSelectedSession(ses)}
                          className={`w-full text-left px-1.5 py-0.5 rounded-[4px] text-[10px] font-medium truncate transition-opacity hover:opacity-85 ${statusBg}`}
                        >
                          {ses.code} · {trainingsMap.get(ses.trainingId)?.title ?? ses.name}
                        </button>
                      );
                    })}
                    {daySessions.length > 3 && (
                      <div className="text-[10px] text-[#5A5B75] px-1">
                        +{daySessions.length - 3} autre(s)
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Week View */}
      {view === 'week' && (
        <div className="grid grid-cols-1 md:grid-cols-7 gap-2.5">
          {weekCells.map((cell, idx) => {
            const daySessions = getSessionsOnDay(cell.iso);
            const isToday = cell.iso === '2026-12-04';
            return (
              <div
                key={cell.iso}
                className="bg-white dark:bg-[#292943] border border-[#1A1A2E]/10 dark:border-white/10 rounded-[6px] p-3 min-h-[220px] flex flex-col"
              >
                <div className="flex items-center justify-between pb-2 mb-2 border-b border-[#1A1A2E]/8 dark:border-white/8">
                  <span className="text-xs font-semibold">{WEEKDAYS[idx]}</span>
                  <span
                    className={`text-xs font-mono-tabular px-1.5 py-0.5 rounded-[4px] ${
                      isToday
                        ? 'bg-[#5B5BD6] text-white'
                        : 'text-[#5A5B75] dark:text-[#A9ABC4]'
                    }`}
                  >
                    {cell.date.getDate()}/{cell.date.getMonth() + 1}
                  </span>
                </div>
                <div className="space-y-2 flex-1">
                  {daySessions.length === 0 ? (
                    <span className="text-[11px] text-[#5A5B75] dark:text-[#A9ABC4]">
                      Aucune session
                    </span>
                  ) : (
                    daySessions.map((ses) => (
                      <button
                        key={ses.id}
                        type="button"
                        onClick={() => setSelectedSession(ses)}
                        className="w-full text-left p-2 rounded-[4px] bg-[#F7F7FC] dark:bg-[#22223A] border border-[#1A1A2E]/8 dark:border-white/8 hover:border-[#5B5BD6] space-y-1"
                      >
                        <div className="text-[11px] font-semibold truncate">
                          {ses.name}
                        </div>
                        <div className="text-[10px] font-mono-tabular text-[#5A5B75] dark:text-[#A9ABC4]">
                          {ses.scheduleTime}
                        </div>
                        <StatusTag status={ses.status} compact />
                      </button>
                    ))
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* List View */}
      {view === 'list' && (
        <div className="bg-white dark:bg-[#292943] border border-[#1A1A2E]/10 dark:border-white/10 rounded-[6px] overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-[#1A1A2E]/10 dark:border-white/10 bg-[#F7F7FC] dark:bg-[#22223A] text-[11px] font-semibold text-[#5A5B75] dark:text-[#A9ABC4]">
                  <th className="py-2.5 px-4">Dates</th>
                  <th className="py-2.5 px-3">Session / Formation</th>
                  <th className="py-2.5 px-3">Formateur</th>
                  <th className="py-2.5 px-3">Lieu</th>
                  <th className="py-2.5 px-4">Statut</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#1A1A2E]/8 dark:divide-white/8">
                {sortedSessionsForList.map((ses) => (
                  <tr
                    key={ses.id}
                    onClick={() => setSelectedSession(ses)}
                    className="hover:bg-[#F7F7FC] dark:hover:bg-white/5 cursor-pointer"
                  >
                    <td className="py-2.5 px-4 tabular-nums whitespace-nowrap">
                      <div>{formatDateRangeFR(ses.startDate, ses.endDate)}</div>
                      <div className="text-[11px] font-mono-tabular text-[#5A5B75]">
                        {ses.scheduleTime}
                      </div>
                    </td>
                    <td className="py-2.5 px-3 font-medium">{ses.name}</td>
                    <td className="py-2.5 px-3 whitespace-nowrap">
                      {trainersMap.get(ses.trainerId)?.fullName ?? '—'}
                    </td>
                    <td className="py-2.5 px-3 text-[#5A5B75] dark:text-[#A9ABC4]">
                      {ses.location}
                    </td>
                    <td className="py-2.5 px-4">
                      <StatusTag status={ses.status} compact />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Session Quick Preview Modal */}
      <Modal
        open={Boolean(selectedSession)}
        onClose={() => setSelectedSession(null)}
        title={selectedSession?.name ?? ''}
        subtitle={selectedSession?.code}
        size="md"
        footer={
          selectedSession && (
            <>
              <button
                type="button"
                onClick={() => {
                  const id = selectedSession.id;
                  setSelectedSession(null);
                  navigate(`/presences?session=${id}`);
                }}
                className="px-3 py-2 text-xs font-medium rounded-[6px] border border-[#1A1A2E]/15 dark:border-white/15"
              >
                Présences
              </button>
              <button
                type="button"
                onClick={() => {
                  const id = selectedSession.id;
                  setSelectedSession(null);
                  navigate(`/sessions/${id}`);
                }}
                className="px-4 py-2 text-xs font-medium rounded-[6px] bg-[#5B5BD6] dark:bg-[#8989FF] text-white dark:text-[#19192D]"
              >
                Ouvrir la fiche session
              </button>
            </>
          )
        }
      >
        {selectedSession && (
          <div className="space-y-3 text-xs">
            <div className="flex items-center gap-2">
              <StatusTag status={selectedSession.status} />
              <span className="text-[#5A5B75] dark:text-[#A9ABC4]">
                {trainingsMap.get(selectedSession.trainingId)?.title}
              </span>
            </div>
            <div className="space-y-2 pt-2 border-t border-[#1A1A2E]/8 dark:border-white/8">
              <div className="flex items-center gap-2">
                <CalendarIcon className="w-4 h-4 text-[#5B5BD6]" />
                <span className="tabular-nums">
                  {formatDateRangeFR(selectedSession.startDate, selectedSession.endDate)} ·{' '}
                  {selectedSession.scheduleTime}
                </span>
              </div>
              <div className="flex items-center gap-2">
                <UserCheck className="w-4 h-4 text-[#5B5BD6]" />
                <span>{trainersMap.get(selectedSession.trainerId)?.fullName}</span>
              </div>
              <div className="flex items-center gap-2">
                <MapPin className="w-4 h-4 text-[#5B5BD6]" />
                <span>{selectedSession.location}</span>
              </div>
              <div className="text-[#5A5B75] dark:text-[#A9ABC4]">
                Capacité :{' '}
                <strong className="font-mono-tabular text-[#1A1A2E] dark:text-[#F0F0FA]">
                  {getSessionReservedEnrollments(db.enrollments, selectedSession.id).length} /{' '}
                  {selectedSession.maxCapacity}
                </strong>{' '}
                inscrits
              </div>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
};
