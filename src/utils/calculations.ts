import {
  AttendanceRecord,
  Enrollment,
  Evaluation,
  EvaluationCriterionScore,
  Session,
  SkillTrackDatabase,
  Training,
} from '@/src/types';

export function computeEvaluationTotalScore(criteriaScores: EvaluationCriterionScore[]): number {
  const sum = criteriaScores.reduce((acc, item) => acc + (Number(item.score) || 0), 0);
  const max = criteriaScores.reduce((acc, item) => acc + (Number(item.maxScore) || 0), 0);
  if (max <= 0) return 0;
  return Math.round((sum / max) * 100);
}

export function getSessionReservedEnrollments(
  enrollments: Enrollment[],
  sessionId: string
): Enrollment[] {
  return enrollments.filter(
    (e) =>
      e.sessionId === sessionId &&
      e.status !== 'Annulée' &&
      e.status !== "Sur liste d'attente"
  );
}

export function getSessionWaitlistEnrollments(
  enrollments: Enrollment[],
  sessionId: string
): Enrollment[] {
  return enrollments.filter(
    (e) => e.sessionId === sessionId && e.status === "Sur liste d'attente"
  );
}

export function getSessionActiveAttendeeEnrollments(
  enrollments: Enrollment[],
  sessionId: string
): Enrollment[] {
  return enrollments.filter(
    (e) =>
      e.sessionId === sessionId &&
      (e.status === 'Confirmée' || e.status === 'Terminée')
  );
}

export function calculateAttendanceRateFromRecords(
  records: AttendanceRecord[],
  sessionsById: Map<string, Session>
): number | null {
  // Exclude records belonging to cancelled sessions
  const validRecords = records.filter((rec) => {
    const ses = sessionsById.get(rec.sessionId);
    return ses && ses.status !== 'Annulée';
  });
  if (validRecords.length === 0) return null;
  const attended = validRecords.filter(
    (r) => r.status === 'Présent' || r.status === 'Retard'
  ).length;
  return Math.round((attended / validRecords.length) * 100);
}

export function calculateParticipantAttendanceRate(
  db: SkillTrackDatabase,
  participantId: string
): number | null {
  const sessionsById = new Map(db.sessions.map((s) => [s.id, s]));
  const records = db.attendance.filter((a) => a.participantId === participantId);
  return calculateAttendanceRateFromRecords(records, sessionsById);
}

export function calculateSessionAttendanceRate(
  db: SkillTrackDatabase,
  sessionId: string
): number | null {
  const session = db.sessions.find((s) => s.id === sessionId);
  if (!session || session.status === 'Annulée') return null;
  const records = db.attendance.filter((a) => a.sessionId === sessionId);
  if (records.length === 0) return null;
  const attended = records.filter(
    (r) => r.status === 'Présent' || r.status === 'Retard'
  ).length;
  return Math.round((attended / records.length) * 100);
}

export function calculateTrainingAttendanceRate(
  db: SkillTrackDatabase,
  trainingId: string
): number | null {
  const sessionsById = new Map(db.sessions.map((s) => [s.id, s]));
  const trainingSessionIds = new Set(
    db.sessions
      .filter((s) => s.trainingId === trainingId && s.status !== 'Annulée')
      .map((s) => s.id)
  );
  const records = db.attendance.filter((a) => trainingSessionIds.has(a.sessionId));
  return calculateAttendanceRateFromRecords(records, sessionsById);
}

export function calculateGlobalAttendanceRate(db: SkillTrackDatabase): number | null {
  const sessionsById = new Map(db.sessions.map((s) => [s.id, s]));
  return calculateAttendanceRateFromRecords(db.attendance, sessionsById);
}

export interface ActionAlertItem {
  id: string;
  category: 'Présences' | 'Évaluations' | 'Clôture' | 'Planification';
  title: string;
  detail: string;
  severity: 'warning' | 'info' | 'danger';
  linkTo: string;
}

export function computeActionAlerts(db: SkillTrackDatabase): ActionAlertItem[] {
  const alerts: ActionAlertItem[] = [];
  const trainingsById = new Map(db.trainings.map((t) => [t.id, t]));

  // 1. Sessions finished or ongoing missing attendance records
  for (const session of db.sessions) {
    if (session.status !== 'Terminée' && session.status !== 'En cours') continue;
    const expectedAttendees = getSessionActiveAttendeeEnrollments(db.enrollments, session.id);
    if (expectedAttendees.length === 0) continue;
    const recordedParticipantIds = new Set(
      db.attendance.filter((a) => a.sessionId === session.id).map((a) => a.participantId)
    );
    const missingCount = expectedAttendees.filter(
      (e) => !recordedParticipantIds.has(e.participantId)
    ).length;
    if (missingCount > 0) {
      alerts.push({
        id: `att-missing-${session.id}`,
        category: 'Présences',
        title: `Présences à enregistrer (${missingCount})`,
        detail: `${session.name} · ${session.code}`,
        severity: session.status === 'Terminée' ? 'danger' : 'warning',
        linkTo: `/presences?session=${session.id}`,
      });
    }
  }

  // 2. Completed sessions missing final / practical evaluations
  for (const session of db.sessions) {
    if (session.status !== 'Terminée') continue;
    const expectedAttendees = getSessionActiveAttendeeEnrollments(db.enrollments, session.id);
    if (expectedAttendees.length === 0) continue;
    const hasFinalOrPractical = db.evaluations.some(
      (ev) =>
        ev.sessionId === session.id &&
        (ev.type === 'Évaluation finale' || ev.type === 'Évaluation pratique' || ev.type === 'Questionnaire')
    );
    if (!hasFinalOrPractical) {
      alerts.push({
        id: `eval-missing-${session.id}`,
        category: 'Évaluations',
        title: 'Évaluation finale en attente',
        detail: `${session.name} · ${expectedAttendees.length} participants`,
        severity: 'warning',
        linkTo: `/evaluations?session=${session.id}`,
      });
    }
  }

  // 3. Active trainings where all sessions are completed (ready for closure review)
  for (const training of db.trainings) {
    if (training.status !== 'Active') continue;
    const trainingSessions = db.sessions.filter(
      (s) => s.trainingId === training.id && s.status !== 'Annulée'
    );
    if (
      trainingSessions.length > 0 &&
      trainingSessions.every((s) => s.status === 'Terminée')
    ) {
      alerts.push({
        id: `close-training-${training.id}`,
        category: 'Clôture',
        title: 'Formation prête pour clôture',
        detail: `${training.title} (${trainingSessions.length} sessions terminées)`,
        severity: 'info',
        linkTo: `/formations/${training.id}`,
      });
    }
  }

  // 4. Upcoming sessions with pending confirmations or full capacity
  for (const session of db.sessions) {
    if (session.status !== 'Planifiée') continue;
    const pending = db.enrollments.filter(
      (e) => e.sessionId === session.id && e.status === 'En attente'
    ).length;
    const waitlist = getSessionWaitlistEnrollments(db.enrollments, session.id).length;
    if (pending > 0 || waitlist > 0) {
      const training = trainingsById.get(session.trainingId);
      alerts.push({
        id: `plan-session-${session.id}`,
        category: 'Planification',
        title:
          pending > 0
            ? `${pending} inscription(s) à confirmer`
            : `${waitlist} candidat(s) sur liste d'attente`,
        detail: `${session.name}${training ? ` · ${training.code}` : ''}`,
        severity: 'info',
        linkTo: `/inscriptions?session=${session.id}`,
      });
    }
  }

  return alerts;
}

export interface BeforeAfterComparison {
  participantId: string;
  sessionId: string;
  trainingId: string;
  initialScore: number;
  finalScore: number;
  delta: number;
  initialDate: string;
  finalDate: string;
}

export function computeBeforeAfterComparisons(
  evaluations: Evaluation[]
): BeforeAfterComparison[] {
  const initials = evaluations.filter((e) => e.type === 'Évaluation initiale');
  const finals = evaluations.filter(
    (e) => e.type === 'Évaluation finale' || e.type === 'Évaluation pratique'
  );
  const results: BeforeAfterComparison[] = [];

  for (const init of initials) {
    const match = finals.find(
      (f) => f.participantId === init.participantId && f.sessionId === init.sessionId
    );
    if (match) {
      results.push({
        participantId: init.participantId,
        sessionId: init.sessionId,
        trainingId: init.trainingId,
        initialScore: init.totalScore,
        finalScore: match.totalScore,
        delta: match.totalScore - init.totalScore,
        initialDate: init.date,
        finalDate: match.date,
      });
    }
  }
  return results;
}

export function getTrainingAvgEvaluationScore(
  evaluations: Evaluation[],
  trainingId: string
): number | null {
  const list = evaluations.filter(
    (e) => e.trainingId === trainingId && e.type !== 'Évaluation initiale'
  );
  if (list.length === 0) return null;
  const total = list.reduce((sum, e) => sum + e.totalScore, 0);
  return Math.round(total / list.length);
}

export function getTrainingParticipantCount(
  enrollments: Enrollment[],
  trainingId: string
): number {
  const uniqueParticipants = new Set(
    enrollments
      .filter(
        (e) =>
          e.trainingId === trainingId &&
          e.status !== 'Annulée' &&
          e.status !== "Sur liste d'attente"
      )
      .map((e) => e.participantId)
  );
  return uniqueParticipants.size;
}

export function getTrainingSessionsCount(sessions: Session[], training: Training): number {
  return sessions.filter((s) => s.trainingId === training.id).length;
}
