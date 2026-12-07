import React, { useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { BarChart3, Edit3, FileBarChart2, Plus, Trash2 } from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { useSkillTrack } from '@/src/context/SkillTrackContext';
import { useTheme } from '@/src/context/ThemeContext';
import {
  Evaluation,
  EvaluationCriterionScore,
  EvaluationType,
} from '@/src/types';
import { Modal } from '@/src/components/ui/Modal';
import { ConfirmModal } from '@/src/components/feedback/ConfirmModal';
import {
  computeBeforeAfterComparisons,
  computeEvaluationTotalScore,
  getSessionActiveAttendeeEnrollments,
} from '@/src/utils/calculations';
import { formatDateFR, todayISO } from '@/src/utils/format';

const EVALUATION_TYPES: EvaluationType[] = [
  'Évaluation initiale',
  'Évaluation finale',
  'Questionnaire',
  'Évaluation pratique',
  'Évaluation de satisfaction',
];

export const EvaluationsPage: React.FC = () => {
  const { db, addEvaluation, updateEvaluation, deleteEvaluation } = useSkillTrack();
  const { resolvedTheme } = useTheme();
  const [searchParams, setSearchParams] = useSearchParams();

  const [tab, setTab] = useState<'list' | 'comparison'>('list');
  const [sessionFilter, setSessionFilter] = useState(
    searchParams.get('session') ?? 'all'
  );
  const [typeFilter, setTypeFilter] = useState('all');

  const [modalOpen, setModalOpen] = useState(false);
  const [editingEval, setEditingEval] = useState<Evaluation | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Evaluation | null>(null);

  const nonCancelledSessions = useMemo(
    () => db.sessions.filter((s) => s.status !== 'Annulée'),
    [db.sessions]
  );

  const [form, setForm] = useState({
    sessionId: nonCancelledSessions[0]?.id ?? '',
    participantId: '',
    type: 'Évaluation finale' as EvaluationType,
    date: todayISO(),
    criteriaScores: db.preferences.defaultCriteria.map((c) => ({
      criterion: c,
      score: 14,
      maxScore: db.preferences.defaultEvaluationScale,
    })),
    comments: '',
    newCriterionName: '',
  });

  const openCreateModal = (preSessionId?: string) => {
    const sesId = preSessionId || (sessionFilter !== 'all' ? sessionFilter : nonCancelledSessions[0]?.id || '');
    const enrollees = getSessionActiveAttendeeEnrollments(db.enrollments, sesId);
    setEditingEval(null);
    setForm({
      sessionId: sesId,
      participantId: enrollees[0]?.participantId ?? db.participants[0]?.id ?? '',
      type: 'Évaluation finale',
      date: todayISO(),
      criteriaScores: db.preferences.defaultCriteria.map((c) => ({
        criterion: c,
        score: 14,
        maxScore: db.preferences.defaultEvaluationScale,
      })),
      comments: '',
      newCriterionName: '',
    });
    setModalOpen(true);
  };

  useEffect(() => {
    if (searchParams.get('action') === 'new') {
      openCreateModal(searchParams.get('session') ?? undefined);
      setSearchParams({}, { replace: true });
    }
  }, [searchParams]);

  const openEditModal = (ev: Evaluation) => {
    setEditingEval(ev);
    setForm({
      sessionId: ev.sessionId,
      participantId: ev.participantId,
      type: ev.type,
      date: ev.date,
      criteriaScores: ev.criteriaScores.map((c) => ({ ...c })),
      comments: ev.comments,
      newCriterionName: '',
    });
    setModalOpen(true);
  };

  const sessionParticipants = useMemo(() => {
    const enr = getSessionActiveAttendeeEnrollments(db.enrollments, form.sessionId);
    if (enr.length > 0) {
      return enr
        .map((e) => db.participants.find((p) => p.id === e.participantId))
        .filter((p): p is NonNullable<typeof p> => Boolean(p));
    }
    return db.participants;
  }, [db.enrollments, db.participants, form.sessionId]);

  const liveTotalScore = useMemo(
    () => computeEvaluationTotalScore(form.criteriaScores),
    [form.criteriaScores]
  );

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    const session = db.sessions.find((s) => s.id === form.sessionId);
    if (!session || !form.participantId) return;

    if (editingEval) {
      updateEvaluation(editingEval.id, {
        type: form.type,
        date: form.date,
        criteriaScores: form.criteriaScores,
        comments: form.comments,
      });
    } else {
      addEvaluation({
        sessionId: session.id,
        trainingId: session.trainingId,
        participantId: form.participantId,
        type: form.type,
        date: form.date,
        criteriaScores: form.criteriaScores,
        comments: form.comments,
      });
    }
    setModalOpen(false);
  };

  const filteredEvaluations = useMemo(() => {
    return db.evaluations.filter((ev) => {
      if (sessionFilter !== 'all' && ev.sessionId !== sessionFilter) return false;
      if (typeFilter !== 'all' && ev.type !== typeFilter) return false;
      return true;
    });
  }, [db.evaluations, sessionFilter, typeFilter]);

  const comparisons = useMemo(
    () => computeBeforeAfterComparisons(db.evaluations),
    [db.evaluations]
  );

  const comparisonChartData = useMemo(() => {
    return comparisons.slice(0, 10).map((c) => {
      const p = db.participants.find((x) => x.id === c.participantId);
      return {
        name: p ? p.fullName.split(' ')[0] : c.participantId,
        Initiale: c.initialScore,
        Finale: c.finalScore,
      };
    });
  }, [comparisons, db.participants]);

  const isDark = resolvedTheme === 'dark';

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-[#1A1A2E] dark:text-[#F0F0FA]">
            Évaluations
          </h1>
          <p className="text-xs text-[#5A5B75] dark:text-[#A9ABC4] mt-0.5">
            Mesure des connaissances, grilles critériées calculées et comparaison avant/après
          </p>
        </div>
        <button
          type="button"
          onClick={() => openCreateModal()}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium rounded-[6px] bg-[#5B5BD6] dark:bg-[#8989FF] text-white dark:text-[#19192D]"
        >
          <Plus className="w-3.5 h-3.5" />
          <span>Saisir une évaluation</span>
        </button>
      </div>

      {/* Tabs */}
      <div className="flex items-center gap-1 border-b border-[#1A1A2E]/10 dark:border-white/10">
        <button
          type="button"
          onClick={() => setTab('list')}
          className={`inline-flex items-center gap-1.5 px-3.5 py-2.5 text-xs font-medium border-b-2 ${
            tab === 'list'
              ? 'border-[#5B5BD6] dark:border-[#8989FF] text-[#5B5BD6] dark:text-[#8989FF]'
              : 'border-transparent text-[#5A5B75] dark:text-[#A9ABC4]'
          }`}
        >
          <FileBarChart2 className="w-3.5 h-3.5" />
          <span>Évaluations saisies ({filteredEvaluations.length})</span>
        </button>
        <button
          type="button"
          onClick={() => setTab('comparison')}
          className={`inline-flex items-center gap-1.5 px-3.5 py-2.5 text-xs font-medium border-b-2 ${
            tab === 'comparison'
              ? 'border-[#5B5BD6] dark:border-[#8989FF] text-[#5B5BD6] dark:text-[#8989FF]'
              : 'border-transparent text-[#5A5B75] dark:text-[#A9ABC4]'
          }`}
        >
          <BarChart3 className="w-3.5 h-3.5" />
          <span>Comparaison Avant / Après ({comparisons.length})</span>
        </button>
      </div>

      {tab === 'list' && (
        <>
          <div className="bg-white dark:bg-[#292943] border border-[#1A1A2E]/10 dark:border-white/10 rounded-[6px] p-3 flex flex-wrap items-center gap-3">
            <select
              value={sessionFilter}
              onChange={(e) => setSessionFilter(e.target.value)}
              className="px-3 py-1.5 text-xs rounded-[6px] bg-[#F7F7FC] dark:bg-[#19192D] border border-[#1A1A2E]/12 dark:border-white/12 max-w-[300px]"
            >
              <option value="all">Toutes les sessions</option>
              {nonCancelledSessions.map((ses) => (
                <option key={ses.id} value={ses.id}>
                  {ses.code} — {ses.name}
                </option>
              ))}
            </select>

            <select
              value={typeFilter}
              onChange={(e) => setTypeFilter(e.target.value)}
              className="px-3 py-1.5 text-xs rounded-[6px] bg-[#F7F7FC] dark:bg-[#19192D] border border-[#1A1A2E]/12 dark:border-white/12"
            >
              <option value="all">Tous les types</option>
              {EVALUATION_TYPES.map((t) => (
                <option key={t} value={t}>
                  {t}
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
                    <th className="py-2.5 px-3">Formation / Session</th>
                    <th className="py-2.5 px-3">Type</th>
                    <th className="py-2.5 px-3">Date</th>
                    <th className="py-2.5 px-3 text-right">Score calculé</th>
                    <th className="py-2.5 px-3">Commentaire</th>
                    <th className="py-2.5 px-4 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#1A1A2E]/8 dark:divide-white/8">
                  {filteredEvaluations.map((ev) => {
                    const p = db.participants.find((x) => x.id === ev.participantId);
                    const ses = db.sessions.find((x) => x.id === ev.sessionId);
                    return (
                      <tr key={ev.id} className="hover:bg-[#F7F7FC] dark:hover:bg-white/5">
                        <td className="py-2.5 px-4 font-semibold">
                          <Link
                            to={`/participants/${ev.participantId}`}
                            className="hover:text-[#5B5BD6] dark:hover:text-[#8989FF]"
                          >
                            {p?.fullName ?? ev.participantId}
                          </Link>
                        </td>
                        <td className="py-2.5 px-3">
                          <div className="font-medium truncate max-w-[210px]">
                            {ses?.name ?? ev.sessionId}
                          </div>
                          <div className="text-[11px] font-mono-tabular text-[#5A5B75] dark:text-[#A9ABC4]">
                            {ses?.code}
                          </div>
                        </td>
                        <td className="py-2.5 px-3 whitespace-nowrap">{ev.type}</td>
                        <td className="py-2.5 px-3 tabular-nums whitespace-nowrap">
                          {formatDateFR(ev.date)}
                        </td>
                        <td className="py-2.5 px-3 text-right font-mono-tabular font-bold text-[#5B5BD6] dark:text-[#8989FF]">
                          {ev.totalScore} %
                        </td>
                        <td className="py-2.5 px-3 text-[#5A5B75] dark:text-[#A9ABC4] max-w-[240px] truncate">
                          {ev.comments || '—'}
                        </td>
                        <td className="py-2.5 px-4 text-right whitespace-nowrap">
                          <div className="inline-flex items-center gap-1">
                            <button
                              type="button"
                              onClick={() => openEditModal(ev)}
                              title="Modifier"
                              className="p-1.5 rounded-[4px] text-[#5A5B75] hover:bg-[#E7E7FA] dark:hover:bg-white/10 hover:text-[#5B5BD6]"
                            >
                              <Edit3 className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => setDeleteTarget(ev)}
                              title="Supprimer"
                              className="p-1.5 rounded-[4px] text-[#5A5B75] hover:bg-[#B85E65]/15 hover:text-[#B85E65]"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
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
        </>
      )}

      {tab === 'comparison' && (
        <div className="space-y-4">
          <div className="bg-white dark:bg-[#292943] border border-[#1A1A2E]/10 dark:border-white/10 rounded-[6px] p-4">
            <h2 className="text-sm font-semibold mb-1">
              Comparaison avant / après (Évaluation initiale vs finale)
            </h2>
            <p className="text-[11px] text-[#5A5B75] dark:text-[#A9ABC4] mb-4">
              Calculée exclusivement lorsque les deux mesures existent pour un même
              participant et une même session.
            </p>
            <div className="h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={comparisonChartData}>
                  <CartesianGrid
                    strokeDasharray="3 3"
                    stroke={isDark ? 'rgba(240,240,250,0.08)' : 'rgba(26,26,46,0.08)'}
                    vertical={false}
                  />
                  <XAxis dataKey="name" tick={{ fontSize: 11 }} />
                  <YAxis domain={[0, 100]} tick={{ fontSize: 11 }} />
                  <Tooltip />
                  <Legend wrapperStyle={{ fontSize: 12 }} />
                  <Bar dataKey="Initiale" fill="#7777E5" radius={[4, 4, 0, 0]} />
                  <Bar dataKey="Finale" fill="#43866C" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="bg-white dark:bg-[#292943] border border-[#1A1A2E]/10 dark:border-white/10 rounded-[6px] overflow-hidden">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-[#1A1A2E]/10 dark:border-white/10 bg-[#F7F7FC] dark:bg-[#22223A] text-[11px] font-semibold text-[#5A5B75] dark:text-[#A9ABC4]">
                  <th className="py-2.5 px-4">Participant</th>
                  <th className="py-2.5 px-3">Formation</th>
                  <th className="py-2.5 px-3 text-right">Score initial</th>
                  <th className="py-2.5 px-3 text-right">Score final</th>
                  <th className="py-2.5 px-4 text-right">Progression</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#1A1A2E]/8 dark:divide-white/8">
                {comparisons.map((c) => {
                  const p = db.participants.find((x) => x.id === c.participantId);
                  const tr = db.trainings.find((t) => t.id === c.trainingId);
                  return (
                    <tr key={c.participantId + c.sessionId}>
                      <td className="py-2.5 px-4 font-medium">
                        {p?.fullName ?? c.participantId}
                      </td>
                      <td className="py-2.5 px-3 text-[#5A5B75] dark:text-[#A9ABC4]">
                        {tr?.title ?? c.trainingId}
                      </td>
                      <td className="py-2.5 px-3 text-right font-mono-tabular">
                        {c.initialScore} %
                      </td>
                      <td className="py-2.5 px-3 text-right font-mono-tabular font-semibold">
                        {c.finalScore} %
                      </td>
                      <td
                        className={`py-2.5 px-4 text-right font-mono-tabular font-bold ${
                          c.delta >= 0 ? 'text-[#43866C]' : 'text-[#B85E65]'
                        }`}
                      >
                        {c.delta >= 0 ? `+${c.delta}` : c.delta} pts
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Create / Edit Evaluation Modal */}
      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editingEval ? 'Modifier l’évaluation' : 'Saisir une évaluation'}
        subtitle="Le score global (%) est calculé automatiquement à partir des critères saisis"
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
              form="eval-form"
              className="px-4 py-2 text-xs font-medium rounded-[6px] bg-[#5B5BD6] dark:bg-[#8989FF] text-white dark:text-[#19192D]"
            >
              Enregistrer ({liveTotalScore} %)
            </button>
          </>
        }
      >
        <form id="eval-form" onSubmit={handleSave} className="space-y-4 text-xs">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block font-medium mb-1">Session</label>
              <select
                disabled={Boolean(editingEval)}
                value={form.sessionId}
                onChange={(e) => {
                  const nextSesId = e.target.value;
                  const enr = getSessionActiveAttendeeEnrollments(
                    db.enrollments,
                    nextSesId
                  );
                  setForm((f) => ({
                    ...f,
                    sessionId: nextSesId,
                    participantId:
                      enr[0]?.participantId ?? db.participants[0]?.id ?? '',
                  }));
                }}
                className="w-full px-3 py-2 rounded-[6px] bg-[#F7F7FC] dark:bg-[#19192D] border border-[#1A1A2E]/15 dark:border-white/15"
              >
                {nonCancelledSessions.map((ses) => (
                  <option key={ses.id} value={ses.id}>
                    {ses.code} — {ses.name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block font-medium mb-1">Participant</label>
              <select
                disabled={Boolean(editingEval)}
                value={form.participantId}
                onChange={(e) =>
                  setForm((f) => ({ ...f, participantId: e.target.value }))
                }
                className="w-full px-3 py-2 rounded-[6px] bg-[#F7F7FC] dark:bg-[#19192D] border border-[#1A1A2E]/15 dark:border-white/15"
              >
                {sessionParticipants.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.fullName}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block font-medium mb-1">Type d’évaluation</label>
              <select
                value={form.type}
                onChange={(e) =>
                  setForm((f) => ({ ...f, type: e.target.value as EvaluationType }))
                }
                className="w-full px-3 py-2 rounded-[6px] bg-[#F7F7FC] dark:bg-[#19192D] border border-[#1A1A2E]/15 dark:border-white/15"
              >
                {EVALUATION_TYPES.map((t) => (
                  <option key={t} value={t}>
                    {t}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block font-medium mb-1">Date</label>
              <input
                type="date"
                value={form.date}
                onChange={(e) => setForm((f) => ({ ...f, date: e.target.value }))}
                className="w-full px-3 py-2 rounded-[6px] bg-[#F7F7FC] dark:bg-[#19192D] border border-[#1A1A2E]/15 dark:border-white/15"
              />
            </div>
          </div>

          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <span className="font-semibold">Critères d’évaluation</span>
              <span className="font-mono-tabular font-bold text-[#5B5BD6] dark:text-[#8989FF]">
                Score calculé : {liveTotalScore} %
              </span>
            </div>
            <div className="space-y-2">
              {form.criteriaScores.map((item, idx) => (
                <div
                  key={item.criterion + idx}
                  className="flex items-center justify-between gap-3 p-2.5 rounded-[6px] bg-[#F7F7FC] dark:bg-[#22223A]"
                >
                  <span className="font-medium flex-1">{item.criterion}</span>
                  <div className="flex items-center gap-2">
                    <input
                      type="number"
                      min={0}
                      max={item.maxScore}
                      step={0.5}
                      value={item.score}
                      onChange={(e) => {
                        const val = Math.min(
                          item.maxScore,
                          Math.max(0, Number(e.target.value))
                        );
                        setForm((f) => {
                          const updated = [...f.criteriaScores];
                          updated[idx] = { ...updated[idx], score: val };
                          return { ...f, criteriaScores: updated };
                        });
                      }}
                      className="w-20 px-2 py-1 rounded-[4px] bg-white dark:bg-[#19192D] border border-[#1A1A2E]/15 dark:border-white/15 text-right font-mono-tabular"
                    />
                    <span className="font-mono-tabular text-[#5A5B75]">
                      / {item.maxScore}
                    </span>
                  </div>
                </div>
              ))}
            </div>

            <div className="flex items-center gap-2 pt-1">
              <input
                type="text"
                value={form.newCriterionName}
                onChange={(e) =>
                  setForm((f) => ({ ...f, newCriterionName: e.target.value }))
                }
                placeholder="Ajouter un critère personnalisé..."
                className="flex-1 px-3 py-1.5 rounded-[6px] bg-[#F7F7FC] dark:bg-[#19192D] border border-[#1A1A2E]/15 dark:border-white/15"
              />
              <button
                type="button"
                onClick={() => {
                  const name = form.newCriterionName.trim();
                  if (!name) return;
                  const newCrit: EvaluationCriterionScore = {
                    criterion: name,
                    score: 12,
                    maxScore: db.preferences.defaultEvaluationScale,
                  };
                  setForm((f) => ({
                    ...f,
                    criteriaScores: [...f.criteriaScores, newCrit],
                    newCriterionName: '',
                  }));
                }}
                className="px-3 py-1.5 rounded-[6px] border border-[#1A1A2E]/15 dark:border-white/15 hover:bg-[#F0F0FA] dark:hover:bg-white/10"
              >
                + Ajouter critère
              </button>
            </div>
          </div>

          <div>
            <label className="block font-medium mb-1">Commentaire pédagogique</label>
            <textarea
              rows={2}
              value={form.comments}
              onChange={(e) => setForm((f) => ({ ...f, comments: e.target.value }))}
              className="w-full px-3 py-2 rounded-[6px] bg-[#F7F7FC] dark:bg-[#19192D] border border-[#1A1A2E]/15 dark:border-white/15"
            />
          </div>
        </form>
      </Modal>

      <ConfirmModal
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={() => {
          if (deleteTarget) deleteEvaluation(deleteTarget.id);
        }}
        title="Supprimer l’évaluation"
        message="Voulez-vous supprimer définitivement cette évaluation ? Les moyennes calculées seront recalculées immédiatement."
        confirmLabel="Supprimer"
        danger
      />
    </div>
  );
};
