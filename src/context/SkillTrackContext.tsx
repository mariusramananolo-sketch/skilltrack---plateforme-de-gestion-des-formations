import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import {
  AttendanceRecord,
  AttendanceStatus,
  DocumentItem,
  Enrollment,
  EnrollmentMode,
  EnrollmentStatus,
  Evaluation,
  EvaluationCriterionScore,
  EvaluationType,
  Participant,
  ParticipantSkill,
  Session,
  Skill,
  SkillTrackDatabase,
  ToastMessage,
  Trainer,
  Training,
  UserPreferences,
  UserProfile,
} from '@/src/types';
import { loadDatabase, resetDatabaseStorage, saveDatabase } from '@/src/services/storage';
import {
  computeEvaluationTotalScore,
  getSessionReservedEnrollments,
} from '@/src/utils/calculations';
import { todayISO } from '@/src/utils/format';

interface ActionResult {
  ok: boolean;
  error?: string;
}

interface SkillTrackContextValue {
  db: SkillTrackDatabase;
  toasts: ToastMessage[];
  dismissToast: (id: string) => void;
  notify: (title: string, variant?: ToastMessage['variant'], description?: string) => void;
  simulatedSignedOut: boolean;
  setSimulatedSignedOut: (value: boolean) => void;

  // Trainings
  addTraining: (data: Omit<Training, 'id' | 'createdAt'>) => Training;
  updateTraining: (id: string, patch: Partial<Training>) => void;
  archiveTraining: (id: string) => void;

  // Sessions
  addSession: (data: Omit<Session, 'id' | 'history'>) => Session;
  updateSession: (id: string, patch: Partial<Session>, historyNote?: string) => void;
  cancelSession: (id: string, reason: string) => void;
  closeSession: (id: string) => void;

  // Participants
  addParticipant: (data: Omit<Participant, 'id' | 'code' | 'registeredAt'>) => Participant;
  updateParticipant: (id: string, patch: Partial<Participant>) => void;
  archiveParticipant: (id: string) => void;

  // Trainers
  addTrainer: (data: Omit<Trainer, 'id' | 'code'>) => Trainer;
  updateTrainer: (id: string, patch: Partial<Trainer>) => void;
  assignTrainerToSession: (sessionId: string, trainerId: string) => void;

  // Enrollments
  enrollParticipant: (params: {
    participantId: string;
    sessionId: string;
    mode: EnrollmentMode;
    status?: EnrollmentStatus;
    placeOnWaitlistIfFull?: boolean;
    comments?: string;
  }) => ActionResult;
  updateEnrollmentStatus: (enrollmentId: string, status: EnrollmentStatus) => ActionResult;
  moveEnrollmentSession: (enrollmentId: string, targetSessionId: string) => ActionResult;
  cancelEnrollment: (enrollmentId: string) => void;

  // Attendance
  upsertAttendance: (params: {
    enrollmentId: string;
    sessionId: string;
    participantId: string;
    status: AttendanceStatus;
    arrivalTime?: string;
    comment?: string;
  }) => void;
  batchSaveAttendance: (
    sessionId: string,
    entries: Array<{
      enrollmentId: string;
      participantId: string;
      status: AttendanceStatus;
      arrivalTime?: string;
      comment?: string;
    }>
  ) => void;

  // Evaluations
  addEvaluation: (params: {
    sessionId: string;
    trainingId: string;
    participantId: string;
    type: EvaluationType;
    date: string;
    criteriaScores: EvaluationCriterionScore[];
    comments: string;
  }) => Evaluation;
  updateEvaluation: (
    id: string,
    patch: {
      criteriaScores?: EvaluationCriterionScore[];
      comments?: string;
      type?: EvaluationType;
      date?: string;
    }
  ) => void;
  deleteEvaluation: (id: string) => void;

  // Skills
  addSkill: (data: Omit<Skill, 'id'>) => Skill;
  upsertParticipantSkill: (params: {
    participantId: string;
    skillId: string;
    initialLevel: number;
    currentLevel: number;
    targetLevel: number;
    trainerComment: string;
  }) => void;

  // Documents
  addDocument: (data: Omit<DocumentItem, 'id' | 'addedAt'>) => DocumentItem;
  deleteDocument: (id: string) => void;

  // Preferences & Profile & Reset
  updatePreferences: (patch: Partial<UserPreferences>) => void;
  updateUserProfile: (patch: Partial<UserProfile>) => void;
  resetDemoData: () => void;
}

const SkillTrackContext = createContext<SkillTrackContextValue | null>(null);

function makeId(prefix: string): string {
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
}

export const SkillTrackProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [db, setDb] = useState<SkillTrackDatabase>(() => loadDatabase());
  const [toasts, setToasts] = useState<ToastMessage[]>([]);
  const [simulatedSignedOut, setSimulatedSignedOut] = useState(false);

  useEffect(() => {
    saveDatabase(db);
  }, [db]);

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const notify = useCallback(
    (title: string, variant: ToastMessage['variant'] = 'success', description?: string) => {
      const id = makeId('toast');
      setToasts((prev) => [...prev, { id, title, description, variant }]);
      setTimeout(() => {
        setToasts((prev) => prev.filter((t) => t.id !== id));
      }, 4200);
    },
    []
  );

  // Trainings
  const addTraining = useCallback(
    (data: Omit<Training, 'id' | 'createdAt'>): Training => {
      const created: Training = {
        ...data,
        id: makeId('fmt'),
        createdAt: todayISO(),
      };
      setDb((prev) => ({ ...prev, trainings: [created, ...prev.trainings] }));
      notify('Formation créée', 'success', created.title);
      return created;
    },
    [notify]
  );

  const updateTraining = useCallback(
    (id: string, patch: Partial<Training>) => {
      setDb((prev) => ({
        ...prev,
        trainings: prev.trainings.map((t) => (t.id === id ? { ...t, ...patch } : t)),
      }));
      notify('Formation mise à jour', 'success');
    },
    [notify]
  );

  const archiveTraining = useCallback(
    (id: string) => {
      setDb((prev) => ({
        ...prev,
        trainings: prev.trainings.map((t) =>
          t.id === id ? { ...t, status: 'Archivée' } : t
        ),
      }));
      notify('Formation archivée', 'info');
    },
    [notify]
  );

  // Sessions
  const addSession = useCallback(
    (data: Omit<Session, 'id' | 'history'>): Session => {
      const created: Session = {
        ...data,
        id: makeId('ses'),
        history: [
          {
            id: makeId('h'),
            date: todayISO(),
            action: 'Session planifiée',
            author: db.userProfile.fullName,
          },
        ],
      };
      setDb((prev) => ({ ...prev, sessions: [created, ...prev.sessions] }));
      notify('Session planifiée', 'success', created.name);
      return created;
    },
    [db.userProfile.fullName, notify]
  );

  const updateSession = useCallback(
    (id: string, patch: Partial<Session>, historyNote?: string) => {
      setDb((prev) => ({
        ...prev,
        sessions: prev.sessions.map((s) =>
          s.id === id
            ? {
                ...s,
                ...patch,
                history: historyNote
                  ? [
                      ...s.history,
                      {
                        id: makeId('h'),
                        date: todayISO(),
                        action: historyNote,
                        author: prev.userProfile.fullName,
                      },
                    ]
                  : s.history,
              }
            : s
        ),
      }));
      notify('Session enregistrée', 'success');
    },
    [notify]
  );

  const cancelSession = useCallback(
    (id: string, reason: string) => {
      setDb((prev) => ({
        ...prev,
        sessions: prev.sessions.map((s) =>
          s.id === id
            ? {
                ...s,
                status: 'Annulée',
                notes: reason || s.notes,
                history: [
                  ...s.history,
                  {
                    id: makeId('h'),
                    date: todayISO(),
                    action: `Session annulée${reason ? ` : ${reason}` : ''}`,
                    author: prev.userProfile.fullName,
                  },
                ],
              }
            : s
        ),
        enrollments: prev.enrollments.map((e) =>
          e.sessionId === id && e.status !== 'Annulée'
            ? { ...e, status: 'Annulée', comments: 'Session annulée' }
            : e
        ),
      }));
      notify('Session annulée', 'warning');
    },
    [notify]
  );

  const closeSession = useCallback(
    (id: string) => {
      setDb((prev) => ({
        ...prev,
        sessions: prev.sessions.map((s) =>
          s.id === id
            ? {
                ...s,
                status: 'Terminée',
                history: [
                  ...s.history,
                  {
                    id: makeId('h'),
                    date: todayISO(),
                    action: 'Session clôturée',
                    author: prev.userProfile.fullName,
                  },
                ],
              }
            : s
        ),
        enrollments: prev.enrollments.map((e) =>
          e.sessionId === id && e.status === 'Confirmée'
            ? { ...e, status: 'Terminée' }
            : e
        ),
      }));
      notify('Session clôturée', 'success');
    },
    [notify]
  );

  // Participants
  const addParticipant = useCallback(
    (data: Omit<Participant, 'id' | 'code' | 'registeredAt'>): Participant => {
      const nextNum = 101 + db.participants.length;
      const created: Participant = {
        ...data,
        id: makeId('prt'),
        code: `PRT-${nextNum}`,
        registeredAt: todayISO(),
      };
      setDb((prev) => ({ ...prev, participants: [created, ...prev.participants] }));
      notify('Participant ajouté', 'success', created.fullName);
      return created;
    },
    [db.participants.length, notify]
  );

  const updateParticipant = useCallback(
    (id: string, patch: Partial<Participant>) => {
      setDb((prev) => ({
        ...prev,
        participants: prev.participants.map((p) => (p.id === id ? { ...p, ...patch } : p)),
      }));
      notify('Fiche participant mise à jour', 'success');
    },
    [notify]
  );

  const archiveParticipant = useCallback(
    (id: string) => {
      setDb((prev) => ({
        ...prev,
        participants: prev.participants.map((p) =>
          p.id === id ? { ...p, status: 'Archivé' } : p
        ),
      }));
      notify('Participant archivé', 'info');
    },
    [notify]
  );

  // Trainers
  const addTrainer = useCallback(
    (data: Omit<Trainer, 'id' | 'code'>): Trainer => {
      const nextNum = String(db.trainers.length + 1).padStart(3, '0');
      const created: Trainer = {
        ...data,
        id: makeId('trn'),
        code: `FRM-${nextNum}`,
      };
      setDb((prev) => ({ ...prev, trainers: [created, ...prev.trainers] }));
      notify('Formateur ajouté', 'success', created.fullName);
      return created;
    },
    [db.trainers.length, notify]
  );

  const updateTrainer = useCallback(
    (id: string, patch: Partial<Trainer>) => {
      setDb((prev) => ({
        ...prev,
        trainers: prev.trainers.map((t) => (t.id === id ? { ...t, ...patch } : t)),
      }));
      notify('Formateur mis à jour', 'success');
    },
    [notify]
  );

  const assignTrainerToSession = useCallback(
    (sessionId: string, trainerId: string) => {
      const trainer = db.trainers.find((t) => t.id === trainerId);
      setDb((prev) => ({
        ...prev,
        sessions: prev.sessions.map((s) =>
          s.id === sessionId
            ? {
                ...s,
                trainerId,
                history: [
                  ...s.history,
                  {
                    id: makeId('h'),
                    date: todayISO(),
                    action: `Formateur assigné : ${trainer?.fullName ?? trainerId}`,
                    author: prev.userProfile.fullName,
                  },
                ],
              }
            : s
        ),
      }));
      notify('Formateur assigné à la session', 'success', trainer?.fullName);
    },
    [db.trainers, notify]
  );

  // Enrollments (with capacity & duplicate enforcement)
  const enrollParticipant = useCallback(
    ({
      participantId,
      sessionId,
      mode,
      status = 'Confirmée',
      placeOnWaitlistIfFull = false,
      comments,
    }: {
      participantId: string;
      sessionId: string;
      mode: EnrollmentMode;
      status?: EnrollmentStatus;
      placeOnWaitlistIfFull?: boolean;
      comments?: string;
    }): ActionResult => {
      const session = db.sessions.find((s) => s.id === sessionId);
      if (!session) return { ok: false, error: 'Session introuvable.' };
      if (session.status === 'Annulée') {
        return { ok: false, error: 'Impossible d’inscrire sur une session annulée.' };
      }

      const duplicate = db.enrollments.find(
        (e) =>
          e.sessionId === sessionId &&
          e.participantId === participantId &&
          e.status !== 'Annulée'
      );
      if (duplicate) {
        return {
          ok: false,
          error: 'Ce participant est déjà inscrit (ou en attente) sur cette session.',
        };
      }

      const reserved = getSessionReservedEnrollments(db.enrollments, sessionId).length;
      let finalStatus: EnrollmentStatus = status;

      if (finalStatus !== "Sur liste d'attente" && reserved >= session.maxCapacity) {
        if (placeOnWaitlistIfFull) {
          finalStatus = "Sur liste d'attente";
        } else {
          return {
            ok: false,
            error: `Capacité maximale atteinte (${reserved}/${session.maxCapacity}). Cochez l’option liste d’attente pour enregistrer le candidat.`,
          };
        }
      }

      const newEnrollment: Enrollment = {
        id: makeId('enr'),
        participantId,
        trainingId: session.trainingId,
        sessionId,
        enrolledAt: todayISO(),
        status: finalStatus,
        mode,
        comments,
      };

      setDb((prev) => ({
        ...prev,
        enrollments: [newEnrollment, ...prev.enrollments],
      }));
      notify(
        finalStatus === "Sur liste d'attente"
          ? 'Inscription placée sur liste d’attente'
          : 'Inscription enregistrée',
        'success'
      );
      return { ok: true };
    },
    [db.enrollments, db.sessions, notify]
  );

  const updateEnrollmentStatus = useCallback(
    (enrollmentId: string, status: EnrollmentStatus): ActionResult => {
      const target = db.enrollments.find((e) => e.id === enrollmentId);
      if (!target) return { ok: false, error: 'Inscription introuvable.' };
      const session = db.sessions.find((s) => s.id === target.sessionId);
      if (!session) return { ok: false, error: 'Session associée introuvable.' };

      const occupiesSeat = (st: EnrollmentStatus) =>
        st === 'Confirmée' || st === 'En attente' || st === 'Terminée';

      if (occupiesSeat(status) && !occupiesSeat(target.status)) {
        const reserved = getSessionReservedEnrollments(db.enrollments, session.id).length;
        if (reserved >= session.maxCapacity) {
          return {
            ok: false,
            error: `Capacité maximale atteinte (${reserved}/${session.maxCapacity}). Libérez une place avant de confirmer.`,
          };
        }
      }

      setDb((prev) => ({
        ...prev,
        enrollments: prev.enrollments.map((e) =>
          e.id === enrollmentId ? { ...e, status } : e
        ),
      }));
      notify(`Statut mis à jour : ${status}`, 'success');
      return { ok: true };
    },
    [db.enrollments, db.sessions, notify]
  );

  const moveEnrollmentSession = useCallback(
    (enrollmentId: string, targetSessionId: string): ActionResult => {
      const current = db.enrollments.find((e) => e.id === enrollmentId);
      if (!current) return { ok: false, error: 'Inscription introuvable.' };
      const targetSession = db.sessions.find((s) => s.id === targetSessionId);
      if (!targetSession) return { ok: false, error: 'Session cible introuvable.' };
      if (targetSession.status === 'Annulée') {
        return { ok: false, error: 'La session cible est annulée.' };
      }

      const duplicate = db.enrollments.find(
        (e) =>
          e.sessionId === targetSessionId &&
          e.participantId === current.participantId &&
          e.status !== 'Annulée' &&
          e.id !== enrollmentId
      );
      if (duplicate) {
        return { ok: false, error: 'Le participant est déjà inscrit dans la session cible.' };
      }

      const reserved = getSessionReservedEnrollments(db.enrollments, targetSessionId).length;
      if (reserved >= targetSession.maxCapacity) {
        return {
          ok: false,
          error: `Capacité maximale atteinte sur la session cible (${reserved}/${targetSession.maxCapacity}).`,
        };
      }

      setDb((prev) => ({
        ...prev,
        enrollments: prev.enrollments.map((e) =>
          e.id === enrollmentId
            ? {
                ...e,
                sessionId: targetSessionId,
                trainingId: targetSession.trainingId,
                status: e.status === "Sur liste d'attente" ? 'Confirmée' : e.status,
              }
            : e
        ),
      }));
      notify('Participant déplacé vers la nouvelle session', 'success', targetSession.name);
      return { ok: true };
    },
    [db.enrollments, db.sessions, notify]
  );

  const cancelEnrollment = useCallback(
    (enrollmentId: string) => {
      setDb((prev) => ({
        ...prev,
        enrollments: prev.enrollments.map((e) =>
          e.id === enrollmentId ? { ...e, status: 'Annulée' } : e
        ),
      }));
      notify('Inscription annulée', 'info');
    },
    [notify]
  );

  // Attendance
  const upsertAttendance = useCallback(
    (params: {
      enrollmentId: string;
      sessionId: string;
      participantId: string;
      status: AttendanceStatus;
      arrivalTime?: string;
      comment?: string;
    }) => {
      setDb((prev) => {
        const existingIdx = prev.attendance.findIndex(
          (a) => a.sessionId === params.sessionId && a.participantId === params.participantId
        );
        const record: AttendanceRecord = {
          id: existingIdx >= 0 ? prev.attendance[existingIdx].id : makeId('att'),
          enrollmentId: params.enrollmentId,
          sessionId: params.sessionId,
          participantId: params.participantId,
          status: params.status,
          arrivalTime: params.arrivalTime,
          comment: params.comment,
          updatedAt: todayISO(),
        };
        const nextAttendance = [...prev.attendance];
        if (existingIdx >= 0) {
          nextAttendance[existingIdx] = record;
        } else {
          nextAttendance.push(record);
        }
        return { ...prev, attendance: nextAttendance };
      });
    },
    []
  );

  const batchSaveAttendance = useCallback(
    (
      sessionId: string,
      entries: Array<{
        enrollmentId: string;
        participantId: string;
        status: AttendanceStatus;
        arrivalTime?: string;
        comment?: string;
      }>
    ) => {
      setDb((prev) => {
        const remaining = prev.attendance.filter((a) => a.sessionId !== sessionId);
        const updated: AttendanceRecord[] = entries.map((entry) => {
          const existing = prev.attendance.find(
            (a) => a.sessionId === sessionId && a.participantId === entry.participantId
          );
          return {
            id: existing?.id ?? makeId('att'),
            enrollmentId: entry.enrollmentId,
            sessionId,
            participantId: entry.participantId,
            status: entry.status,
            arrivalTime: entry.arrivalTime,
            comment: entry.comment,
            updatedAt: todayISO(),
          };
        });
        return { ...prev, attendance: [...remaining, ...updated] };
      });
      notify('Feuille de présence enregistrée', 'success');
    },
    [notify]
  );

  // Evaluations
  const addEvaluation = useCallback(
    (params: {
      sessionId: string;
      trainingId: string;
      participantId: string;
      type: EvaluationType;
      date: string;
      criteriaScores: EvaluationCriterionScore[];
      comments: string;
    }): Evaluation => {
      const created: Evaluation = {
        id: makeId('evl'),
        sessionId: params.sessionId,
        trainingId: params.trainingId,
        participantId: params.participantId,
        type: params.type,
        date: params.date,
        criteriaScores: params.criteriaScores,
        totalScore: computeEvaluationTotalScore(params.criteriaScores),
        comments: params.comments,
      };
      setDb((prev) => ({ ...prev, evaluations: [created, ...prev.evaluations] }));
      notify('Évaluation enregistrée', 'success', `Score calculé : ${created.totalScore} %`);
      return created;
    },
    [notify]
  );

  const updateEvaluation = useCallback(
    (
      id: string,
      patch: {
        criteriaScores?: EvaluationCriterionScore[];
        comments?: string;
        type?: EvaluationType;
        date?: string;
      }
    ) => {
      setDb((prev) => ({
        ...prev,
        evaluations: prev.evaluations.map((ev) => {
          if (ev.id !== id) return ev;
          const nextCriteria = patch.criteriaScores ?? ev.criteriaScores;
          return {
            ...ev,
            ...patch,
            criteriaScores: nextCriteria,
            totalScore: computeEvaluationTotalScore(nextCriteria),
          };
        }),
      }));
      notify('Évaluation mise à jour', 'success');
    },
    [notify]
  );

  const deleteEvaluation = useCallback(
    (id: string) => {
      setDb((prev) => ({
        ...prev,
        evaluations: prev.evaluations.filter((e) => e.id !== id),
      }));
      notify('Évaluation supprimée', 'info');
    },
    [notify]
  );

  // Skills
  const addSkill = useCallback(
    (data: Omit<Skill, 'id'>): Skill => {
      const created: Skill = { ...data, id: makeId('skl') };
      setDb((prev) => ({ ...prev, skills: [created, ...prev.skills] }));
      notify('Compétence ajoutée au référentiel', 'success', created.name);
      return created;
    },
    [notify]
  );

  const upsertParticipantSkill = useCallback(
    (params: {
      participantId: string;
      skillId: string;
      initialLevel: number;
      currentLevel: number;
      targetLevel: number;
      trainerComment: string;
    }) => {
      setDb((prev) => {
        const idx = prev.participantSkills.findIndex(
          (ps) =>
            ps.participantId === params.participantId && ps.skillId === params.skillId
        );
        const record: ParticipantSkill = {
          id: idx >= 0 ? prev.participantSkills[idx].id : makeId('psk'),
          participantId: params.participantId,
          skillId: params.skillId,
          initialLevel: params.initialLevel,
          currentLevel: params.currentLevel,
          targetLevel: params.targetLevel,
          evaluatedAt: todayISO(),
          trainerComment: params.trainerComment,
        };
        const next = [...prev.participantSkills];
        if (idx >= 0) next[idx] = record;
        else next.unshift(record);
        return { ...prev, participantSkills: next };
      });
      notify('Suivi de compétence enregistré', 'success');
    },
    [notify]
  );

  // Documents
  const addDocument = useCallback(
    (data: Omit<DocumentItem, 'id' | 'addedAt'>): DocumentItem => {
      const created: DocumentItem = {
        ...data,
        id: makeId('doc'),
        addedAt: todayISO(),
      };
      setDb((prev) => ({ ...prev, documents: [created, ...prev.documents] }));
      notify('Document ajouté', 'success', created.name);
      return created;
    },
    [notify]
  );

  const deleteDocument = useCallback(
    (id: string) => {
      setDb((prev) => ({
        ...prev,
        documents: prev.documents.filter((d) => d.id !== id),
      }));
      notify('Document supprimé', 'info');
    },
    [notify]
  );

  // Preferences & Profile
  const updatePreferences = useCallback(
    (patch: Partial<UserPreferences>) => {
      setDb((prev) => ({
        ...prev,
        preferences: { ...prev.preferences, ...patch },
      }));
      notify('Préférences enregistrées', 'success');
    },
    [notify]
  );

  const updateUserProfile = useCallback(
    (patch: Partial<UserProfile>) => {
      setDb((prev) => ({
        ...prev,
        userProfile: { ...prev.userProfile, ...patch },
      }));
      notify('Profil mis à jour', 'success');
    },
    [notify]
  );

  const resetDemoData = useCallback(() => {
    const fresh = resetDatabaseStorage();
    setDb(fresh);
    notify('Données de démonstration réinitialisées', 'info');
  }, [notify]);

  return (
    <SkillTrackContext.Provider
      value={{
        db,
        toasts,
        dismissToast,
        notify,
        simulatedSignedOut,
        setSimulatedSignedOut,
        addTraining,
        updateTraining,
        archiveTraining,
        addSession,
        updateSession,
        cancelSession,
        closeSession,
        addParticipant,
        updateParticipant,
        archiveParticipant,
        addTrainer,
        updateTrainer,
        assignTrainerToSession,
        enrollParticipant,
        updateEnrollmentStatus,
        moveEnrollmentSession,
        cancelEnrollment,
        upsertAttendance,
        batchSaveAttendance,
        addEvaluation,
        updateEvaluation,
        deleteEvaluation,
        addSkill,
        upsertParticipantSkill,
        addDocument,
        deleteDocument,
        updatePreferences,
        updateUserProfile,
        resetDemoData,
      }}
    >
      {children}
    </SkillTrackContext.Provider>
  );
};

export function useSkillTrack() {
  const ctx = useContext(SkillTrackContext);
  if (!ctx) throw new Error('useSkillTrack must be used inside SkillTrackProvider');
  return ctx;
}
